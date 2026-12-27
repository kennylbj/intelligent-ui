import variant from '@jitl/quickjs-wasmfile-release-sync';
import {
  newQuickJSWASMModuleFromVariant,
  newVariant,
  type QuickJSContext,
  type QuickJSHandle,
  type QuickJSRuntime,
  type QuickJSWASMModule,
} from 'quickjs-emscripten-core';
import { LIMITS } from '../core/limits.js';
import type {
  CallMessage,
  ErrorCode,
  Failure,
  LoadMessage,
} from '../core/protocol.js';
import { type Result, readResult } from './check.js';
import { compile } from './compile.js';
import { createFormatters, type Formatter } from './intl.js';

/**
 * Starts QuickJS from its WebAssembly file, with a fixed ceiling on its memory. `setMemoryLimit` of the
 * runtime is no use here: in WebAssembly builds it doesn't count the size of
 * the blocks, and a program could fill gigabytes before it applied.
 */
export const startQuickJS = (
  wasmBinary: ArrayBuffer,
): Promise<QuickJSWASMModule> =>
  newQuickJSWASMModuleFromVariant(
    newVariant(variant, {
      wasmBinary,
      // Never read. Without it, QuickJS makes a URL from `import.meta.url`, which
      // a classic worker doesn't have, and fails.
      wasmLocation: 'quickjs.wasm',
      wasmMemory: new WebAssembly.Memory(LIMITS.memory),
    }),
  );

const TOO_LONG: Failure = {
  code: 'timeout',
  message: 'The program ran too long',
};

/** A run that ended with an error the guest runtime could not catch. */
class RunError extends Error {
  readonly failure: Failure;
  constructor(failure: Failure) {
    super(failure.message);
    this.failure = failure;
  }
}

/** Whatever goes wrong with a program is an answer, never a crash. */
const failureOf = (error: unknown, code: ErrorCode): Failure =>
  error instanceof RunError
    ? error.failure
    : { code, message: String((error as Error).message).slice(0, 500) };

/**
 * Measures how long a program has been running. QuickJS asks every fraction of
 * a millisecond, so a longer gap means that the computer was busy with
 * something else, and doesn't count in full.
 */
class Clock {
  late = false;
  private spent = 0;
  private last = 0;

  start(): void {
    this.late = false;
    this.spent = 0;
    this.last = performance.now();
  }

  tick(): boolean {
    const now = performance.now();
    this.spent += Math.min(now - this.last, 20);
    this.last = now;
    this.late = this.spent > LIMITS.run;
    return this.late;
  }
}

/**
 * One program in one QuickJS context, with limits on time and memory. There is
 * no clean-up: the Worker is ended as a whole.
 */
export class Engine {
  private readonly runtime: QuickJSRuntime;
  private readonly context: QuickJSContext;
  private readonly guest: QuickJSHandle;
  private readonly clock = new Clock();

  constructor(quickjs: QuickJSWASMModule, guestCode: string) {
    this.runtime = quickjs.newRuntime();
    this.runtime.setMaxStackSize(LIMITS.stack);
    this.context = this.runtime.newContext();
    // Before the clock is connected: this is our own code, however long it
    // takes on a slow computer.
    this.guest = this.run('sandbox', () => this.context.evalCode(guestCode));
    this.connectIntl();
    this.runtime.setInterruptHandler(() => this.clock.tick());
  }

  load(message: Omit<LoadMessage, 'id' | 'type'>): Result {
    const { source, names, state, fresh } = message;
    if (source.length > LIMITS.source) {
      return { error: { code: 'limit', message: 'The source is too long' } };
    }
    let program: QuickJSHandle;
    try {
      const code = compile(source, names);
      program = this.run('compile', () => this.context.evalCode(code));
    } catch (error) {
      // Nothing of it has run, so the program before it isn't touched.
      return { error: failureOf(error, 'compile') };
    }
    return this.finish(
      this.guarded(() =>
        this.ask('load', [
          program,
          this.evaluate(JSON.stringify(names)),
          state === null ? this.context.null : this.context.newString(state),
          fresh ? this.context.true : this.context.false,
        ]),
      ),
    );
  }

  call(message: Omit<CallMessage, 'id' | 'type'>): Result {
    let failure: Failure | undefined;
    try {
      this.invoke('handler', 'call', [
        this.context.newString(message.handler),
        this.context.newString(JSON.stringify(message.args)),
      ]).dispose();
      this.runJobs();
    } catch (error) {
      failure = failureOf(error, 'handler');
    }
    // Drawn even after a failure: the handler may have done half of its work.
    const result = this.finish(this.settle());
    return failure ? { ...result, error: failure } : result;
  }

  private settle(): Result {
    return this.guarded(() => this.ask('settle', []));
  }

  /** Runs what waits for promises, and goes back if there is no drawing. */
  private finish(first: Result): Result {
    let result = first;
    try {
      // Drawing may start promises, and they may change the state again.
      for (let i = 0; i < 3 && result.drawing && this.runJobs() > 0; i++) {
        const { error, drawing } = result;
        const next = this.settle();
        next.error ??= error;
        next.drawing?.asks.unshift(...drawing.asks);
        result = next;
      }
    } catch (error) {
      result = { ...result, error: failureOf(error, 'handler') };
    }
    if (!result.drawing) {
      this.guarded(() => {
        this.invoke('sandbox', 'recover', []).dispose();
        return {};
      });
    }
    return result;
  }

  /** Lets `async` functions go on after an `await`. Returns how many did. */
  private runJobs(): number {
    this.clock.start();
    const result = this.runtime.executePendingJobs(1000);
    if (result.error) {
      throw new RunError(this.describe(result.error, 'handler'));
    }
    const count = result.value;
    result.dispose();
    // An endless loop in a promise ends without an error.
    if (this.clock.late) throw new RunError(TOO_LONG);
    return count;
  }

  private connectIntl(): void {
    const { context } = this;
    const createFormatter = createFormatters();
    const made = new Map<number, Formatter>();
    let lastId = 0;
    const make = context.newFunction('make', (name, setup) => {
      const formatter = createFormatter(
        context.getString(name),
        context.getString(setup),
      );
      made.set(++lastId, formatter);
      // The guest forgets its formatters earlier than this.
      made.delete(lastId - 2 * LIMITS.formats);
      return context.newNumber(lastId);
    });
    const use = context.newFunction('use', (id, ...handles) => {
      const formatter = made.get(context.getNumber(id));
      if (!formatter) throw new TypeError('Unknown format');
      const args = formatter.takes.map((type, i) => {
        const handle = handles[i] ?? context.undefined;
        return type === 'number'
          ? context.getNumber(handle)
          : context.getString(handle);
      });
      const result = formatter.use(...args);
      return typeof result === 'number'
        ? context.newNumber(result)
        : context.newString(result);
    });
    this.invoke('sandbox', 'install', [make, use]).dispose();
  }

  private guarded(run: () => Result): Result {
    try {
      return run();
    } catch (error) {
      return { error: failureOf(error, 'render') };
    }
  }

  private evaluate(json: string): QuickJSHandle {
    return this.run('sandbox', () => this.context.evalCode(`(${json})`));
  }

  /** Calls a function of the guest runtime that returns a result as text. */
  private ask(name: string, args: QuickJSHandle[]): Result {
    const handle = this.invoke('render', name, args);
    try {
      return readResult(this.context.getString(handle));
    } finally {
      handle.dispose();
    }
  }

  private invoke(
    code: ErrorCode,
    name: string,
    args: QuickJSHandle[],
  ): QuickJSHandle {
    const target = this.context.getProp(this.guest, name);
    try {
      return this.run(code, () =>
        this.context.callFunction(target, this.context.undefined, ...args),
      );
    } finally {
      target.dispose();
      for (const arg of args) if (arg.alive) arg.dispose();
    }
  }

  private run(
    code: ErrorCode,
    work: () => ReturnType<QuickJSContext['evalCode']>,
  ): QuickJSHandle {
    this.clock.start();
    const result = work();
    if (result.error) throw new RunError(this.describe(result.error, code));
    return result.value;
  }

  private describe(error: QuickJSHandle, code: ErrorCode): Failure {
    const { late } = this.clock;
    let message = 'Unknown error';
    try {
      const value = this.context.dump(error);
      message = value?.message
        ? `${value.name}: ${value.message}`
        : String(value);
    } catch {
      // The error itself can't be read.
    }
    error.dispose();
    if (late) return TOO_LONG;
    return {
      // Without any memory left, QuickJS throws null.
      code: /out of memory|^null$/.test(message) ? 'limit' : code,
      message: message.slice(0, 500),
    };
  }
}
