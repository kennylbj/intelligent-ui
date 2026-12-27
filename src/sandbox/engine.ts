import {
  newQuickJSWASMModuleFromVariant,
  newVariant,
  type QuickJSContext,
  type QuickJSHandle,
  type QuickJSRuntime,
  type QuickJSSyncVariant,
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

/**
 * Starts QuickJS with a fixed ceiling on its memory. `setMemoryLimit` of the
 * runtime is no use here: in WebAssembly builds it doesn't count the size of
 * the blocks, and a program could fill gigabytes before it applied.
 */
export const startQuickJS = (
  variant: QuickJSSyncVariant,
): Promise<QuickJSWASMModule> =>
  newQuickJSWASMModuleFromVariant(
    newVariant(variant, { wasmMemory: new WebAssembly.Memory(LIMITS.memory) }),
  );

/** A run that ended with an error the guest runtime could not catch. */
class RunError extends Error {
  readonly failure: Failure;
  constructor(failure: Failure) {
    super(failure.message);
    this.failure = failure;
  }
}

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
    this.runtime.setInterruptHandler(() => this.clock.tick());
  }

  load(message: Omit<LoadMessage, 'id' | 'type'>): Result {
    const { source, names, state, resume } = message;
    if (source.length > LIMITS.source) {
      return this.failed('limit', 'The source is too long');
    }
    let code: string;
    try {
      code = compile(source, names);
    } catch (error) {
      return this.failed('compile', (error as Error).message);
    }
    return this.guarded(() => {
      const program = this.run('compile', () => this.context.evalCode(code));
      try {
        return this.ask('load', [
          program,
          this.evaluate(JSON.stringify(names)),
          state === null ? this.context.null : this.context.newString(state),
          resume ? this.context.true : this.context.false,
        ]);
      } finally {
        if (program.alive) program.dispose();
      }
    });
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
      if (!(error instanceof RunError)) throw error;
      failure = error.failure;
    }
    // Drawn even after a failure: the handler may have done half of its work.
    const result = this.guarded(() => this.ask('settle', []));
    if (!result.drawing) {
      this.guarded(() => {
        this.invoke('sandbox', 'recover', []).dispose();
        return {};
      });
    }
    return failure && !result.error ? { ...result, error: failure } : result;
  }

  /** Lets `async` handlers go on after an `await`. */
  private runJobs(): void {
    this.clock.start();
    const result = this.runtime.executePendingJobs(1000);
    if (result.error) {
      throw new RunError(this.describe(result.error, 'handler'));
    }
    result.dispose();
  }

  private guarded(run: () => Result): Result {
    try {
      return run();
    } catch (error) {
      if (error instanceof RunError) return { error: error.failure };
      return this.failed('render', (error as Error).message);
    }
  }

  private failed(code: ErrorCode, message: string): Result {
    return { error: { code, message: message.slice(0, 500) } };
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
    if (late) return { code: 'timeout', message: 'The program ran too long' };
    return {
      code: /out of memory/.test(message) ? 'limit' : code,
      message: message.slice(0, 500),
    };
  }
}
