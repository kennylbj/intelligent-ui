import { LIMITS } from '../core/limits.js';
import {
  type Failure,
  type FromWorker,
  type Node,
  PROTOCOL,
  type ResultMessage,
  type ToWorker,
  type Value,
} from '../core/protocol.js';
import { visibleText } from '../core/text.js';
import { sharedPool, type Tenant, type WorkerPool } from './pool.js';

export interface SessionOptions {
  /** Names of the components a program may use. */
  names: string[];
  createWorker: () => Worker;
  /**
   * A new drawing: of a new source, or after an action. `frame` says that the
   * program wants to be called before the next frame.
   */
  onDrawing: (tree: Node, isNewSource: boolean, frame: boolean) => void;
  /** The final source can't be drawn. Null stands for whatever comes. */
  onBroken: (failure: Failure, source: string | null) => void;
  /** An action failed; the drawing on screen still stands. */
  onError: (failure: Failure) => void;
  onAsk: (text: string) => void;
  pool?: WorkerPool;
}

interface LoadOptions {
  /** Another program, and not a longer version of the one before. */
  fresh?: boolean;
  /** Nothing more will come. */
  final?: boolean;
}

type Job =
  | ({ type: 'load'; source: string } & Required<LoadOptions>)
  | {
      type: 'call';
      handler: string;
      args: Value[];
      click: boolean;
      done: ((failed: boolean) => void)[];
    };

/** After this many Workers in a row had to be ended, the UI is given up. */
const MAX_KILLS = 2;

/** Where something is that the user drags. */
const isPosition = (value: Value | undefined): boolean =>
  typeof value === 'object' &&
  value !== null &&
  Object.keys(value).sort().join() === 'x,y';

/** Values that come in quick succession and replace each other. */
const isStream = (args: Value[]) =>
  args.length === 1 &&
  (['number', 'string'].includes(typeof args[0]) || isPosition(args[0]));

/**
 * The state may not fit: it can miss something that only the last Worker knew.
 * Better a UI without it than none, unless there is more to come and the
 * drawing on screen can stay.
 */
const mayWorkWithoutState = ({ drawing, error }: ResultMessage): boolean =>
  !drawing && error?.code === 'render';

/**
 * One UI and the Worker that runs it. The Worker comes and goes: the session
 * keeps the source and the last state, and starts another one when the user
 * comes back to it.
 */
export class Session implements Tenant {
  private readonly options: SessionOptions;
  private readonly pool: WorkerPool;
  private worker: Worker | null = null;
  private ready = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private lastId = 0;
  private kills = 0;
  private closed = false;
  private givenUp = false;
  private isMoving = false;

  private queue: Job[] = [];
  private current: {
    id: number;
    job: Job | null;
    /** A `load` that goes on with a state. */
    hasState: boolean;
  } | null = null;

  /** The last source that could be drawn, and its state. */
  private source: string | null = null;
  private state: string | null = null;
  private lossy = false;
  /** The newest source, if it can't be drawn. */
  private failed: {
    source: string;
    failure: Failure;
    /** It may work without the state. */
    mayWork: boolean;
  } | null = null;
  /** Another program has begun, but nothing of it could be drawn yet. */
  private changing = false;
  /** The Worker has `source` loaded. */
  private loaded = false;

  constructor(options: SessionOptions) {
    this.options = options;
    this.pool = options.pool ?? sharedPool;
  }

  get idle(): boolean {
    const isBusy = this.current !== null || this.queue.length > 0;
    return this.ready && !isBusy && !this.isMoving;
  }

  get saved(): boolean {
    return this.source === null || (this.state !== null && !this.lossy);
  }

  /** Draws a source. Only the newest one that is waiting counts. */
  load(
    source: string,
    { fresh = false, final = false }: LoadOptions = {},
  ): void {
    if (this.closed) return;
    if (this.givenUp) {
      if (!fresh) return;
      this.givenUp = false;
      this.kills = 0;
    }
    this.failed = null;
    const skipped = this.queue.find((job) => job.type === 'load');
    this.queue = this.queue.filter((job) => job !== skipped);
    this.queue.push({
      type: 'load',
      source,
      fresh: fresh || (skipped?.type === 'load' && skipped.fresh),
      final,
    });
    this.pump();
  }

  /** Nothing more will come: the source that came last is the final one. */
  complete(): void {
    const loads = [this.current?.job, ...this.queue].filter(
      (job) => job?.type === 'load',
    );
    const last = loads.at(-1);
    if (last) {
      last.final = true;
    } else if (this.failed) {
      const { source, failure, mayWork } = this.failed;
      if (mayWork) this.load(source, { fresh: true, final: true });
      else this.options.onBroken(failure, source);
    }
  }

  /** The user has it on screen. */
  touch(): void {
    this.pool.touch(this);
  }

  /**
   * Whether a moving picture is on the screen. Such a UI is never idle: between
   * two frames another one would take its Worker.
   */
  set moving(isMoving: boolean) {
    this.isMoving = isMoving;
    if (!isMoving) this.pool.rest();
  }

  /**
   * Runs a handler. Resolves when its effect is drawn, or when it failed, which
   * is what it resolves to.
   */
  call(handler: string, args: Value[], click: boolean): Promise<boolean> {
    if (this.closed || this.givenUp) return Promise.resolve(true);
    return new Promise((resolve) => {
      const last = this.queue.at(-1);
      if (
        !click &&
        last?.type === 'call' &&
        !last.click &&
        last.handler === handler &&
        isStream(args)
      ) {
        // Something being dragged: only the newest value matters.
        last.args = args;
        last.done.push(resolve);
      } else {
        this.queue.push({
          type: 'call',
          handler,
          args,
          click,
          done: [resolve],
        });
      }
      this.pump();
    });
  }

  close(): void {
    this.closed = true;
    this.end();
  }

  private end(): void {
    this.stop();
    this.dropJobs();
    this.pool.release(this);
  }

  start(): void {
    this.ready = false;
    this.loaded = false;
    try {
      const worker = this.options.createWorker();
      this.worker = worker;
      worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
        if (this.worker === worker) this.receive(data);
      };
      worker.onerror = (event) => {
        event.preventDefault?.();
        if (this.worker === worker) {
          this.giveUp(event.message || 'The Worker could not start');
        }
      };
      this.arm(LIMITS.start);
    } catch (error) {
      this.giveUp((error as Error).message);
    }
  }

  suspend(): void {
    this.stop();
  }

  private stop(): void {
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.loaded = false;
  }

  private pump(): void {
    const next = this.queue[0];
    if (this.current || !next) return;
    if (!this.worker) {
      this.pool.request(this);
      return;
    }
    if (!this.ready) return;
    this.pool.touch(this);

    if (next.type === 'load') {
      this.queue.shift();
      const fresh = next.fresh || this.changing;
      this.send(next, {
        type: 'load',
        source: next.source,
        names: this.options.names,
        state: this.loaded || fresh ? null : this.state,
        fresh,
      });
    } else if (this.loaded) {
      this.queue.shift();
      this.send(next, {
        type: 'call',
        handler: next.handler,
        args: next.args,
      });
    } else if (this.source !== null) {
      // A new Worker: first back to where the last one was.
      this.send(null, {
        type: 'load',
        source: this.source,
        names: this.options.names,
        state: this.state,
        fresh: false,
      });
    } else {
      // Nothing was ever drawn, so there is nothing to call.
      this.queue.shift();
      this.finish(next);
      this.pump();
    }
  }

  private send(
    job: Job | null,
    message: ToWorker extends infer M
      ? M extends ToWorker
        ? Omit<M, 'id'>
        : never
      : never,
  ): void {
    const id = ++this.lastId;
    const hasState = message.type === 'load' && !message.fresh;
    this.current = { id, job, hasState };
    this.worker?.postMessage({ ...message, id });
    this.arm(LIMITS.answer);
  }

  private receive(message: FromWorker): void {
    if ('type' in message) {
      if (this.ready) return;
      clearTimeout(this.timer);
      if (message.protocol !== PROTOCOL) {
        this.giveUp('The Worker file belongs to another version');
        return;
      }
      this.ready = true;
    } else {
      if (message.id !== this.current?.id) return;
      clearTimeout(this.timer);
      const { job, hasState } = this.current;
      this.current = null;
      const isFinal = job === null || (job.type === 'load' && job.final);
      if (isFinal && hasState && mayWorkWithoutState(message)) {
        this.startAgain(job);
        return;
      }
      this.apply(job, message, hasState);
      if (job) {
        this.kills = 0;
        this.finish(job, message.error !== undefined);
      }
    }
    this.pump();
    this.pool.rest();
  }

  private startAgain(job: Job | null): void {
    this.send(job, {
      type: 'load',
      source: job?.type === 'load' ? job.source : (this.source ?? ''),
      names: this.options.names,
      state: null,
      fresh: true,
    });
  }

  private apply(
    job: Job | null,
    message: ResultMessage,
    hasState: boolean,
  ): void {
    const { onDrawing, onError, onAsk } = this.options;
    const { drawing, error } = message;
    if (drawing) {
      this.state = drawing.state;
      this.lossy = drawing.lossy;
      this.loaded = true;
      if (job?.type === 'load') {
        this.source = job.source;
        this.changing = false;
      }
      if (job) {
        onDrawing(drawing.tree, job.type === 'load', drawing.frame);
      } else if (!hasState) {
        // The UI came back without its state, and has to be shown like that. A
        // click that was waiting for it was meant for something else.
        onDrawing(drawing.tree, false, drawing.frame);
        this.dropCalls();
      }
      if (error) onError(error);
      // Checked in the Worker as well, but a program that broke out of the
      // sandbox would be in there.
      const text = visibleText(String(drawing.asks?.at(-1) ?? ''), LIMITS.ask);
      if (job?.type === 'call' && job.click && text) onAsk(text);
    } else {
      // An answer with nothing in it would be asked for again and again.
      const failure = error ?? { code: 'sandbox', message: 'No answer' };
      if (job?.type === 'call') onError(failure);
      else this.break(job, failure, hasState && mayWorkWithoutState(message));
    }
  }

  private break(job: Job | null, failure: Failure, mayWork = false): void {
    if (job?.type === 'load') {
      if (job.fresh) this.changing = true;
      this.failed = { source: job.source, failure, mayWork };
      if (job.final) this.options.onBroken(failure, job.source);
    } else {
      // The source that worked before can't be brought back.
      this.source = null;
      this.options.onBroken(failure, null);
    }
  }

  private finish(job: Job, failed = false): void {
    if (job.type === 'call') for (const done of job.done) done(failed);
  }

  private dropCalls(): void {
    const calls = this.queue.filter((job) => job.type === 'call');
    this.queue = this.queue.filter((job) => job.type !== 'call');
    for (const job of calls) this.finish(job);
  }

  private dropJobs(): void {
    const jobs = this.queue.splice(0);
    if (this.current?.job) jobs.unshift(this.current.job);
    this.current = null;
    for (const job of jobs) this.finish(job);
  }

  private arm(ms: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      // The page itself may have been busy, with the answer already waiting.
      this.timer = setTimeout(() => this.kill(), 50);
    }, ms);
  }

  /** The Worker doesn't answer. */
  private kill(): void {
    if (!this.ready) {
      this.giveUp('The Worker did not start in time');
      return;
    }
    const job = this.current?.job ?? null;
    this.current = null;
    this.stop();
    this.pool.release(this);
    if (++this.kills >= MAX_KILLS) {
      if (job) this.finish(job, true);
      this.giveUp('The program does not answer', 'timeout');
      return;
    }
    const failure: Failure = {
      code: 'timeout',
      message: 'The program ran too long',
    };
    if (job?.type === 'call') this.options.onError(failure);
    else this.break(job, failure);
    if (job) this.finish(job, true);
    this.pump();
  }

  private giveUp(message: string, code: Failure['code'] = 'sandbox'): void {
    this.givenUp = true;
    this.source = null;
    this.end();
    this.options.onBroken({ code, message }, null);
  }
}
