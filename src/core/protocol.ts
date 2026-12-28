/**
 * What crosses the Worker boundary. Plain JSON only. Raise the number when a
 * message changes shape: a page can load an older Worker file from its cache.
 */
export const PROTOCOL = 3;

/** The handler that runs every `useFrame` of a program. Its argument is `dt`. */
export const FRAME = 'frame';

export type Value =
  null | string | number | boolean | Value[] | { [key: string]: Value };

/**
 * A function inside the sandbox, named by the place it was given to. Only a
 * prop as a whole can be one, never something inside its data.
 */
export interface HandlerRef {
  $fn: string;
}

/** An element used as a prop value, such as a tag in a table cell. */
export interface ElementRef {
  $el: Element;
}

export interface Element {
  /** Component or HTML tag; empty for a group without a box of its own. */
  t: string;
  /** Unique among the siblings, and stable while the element stays in place. */
  k: string;
  /** Props: a `HandlerRef`, or data that may hold `ElementRef`s. */
  p?: { [key: string]: Value };
  c?: Node[];
}

export type Node = string | Element;

export type ErrorCode =
  /** The source is not valid code, or has no component to draw. */
  | 'compile'
  /** The program failed while drawing. */
  | 'render'
  /** The program failed while handling a click or an input. */
  | 'handler'
  /** The program ran for too long. */
  | 'timeout'
  /** The program or its drawing is too large. */
  | 'limit'
  /** The sandbox could not start or was ended. */
  | 'sandbox';

export interface Failure {
  code: ErrorCode;
  message: string;
}

export interface LoadMessage {
  id: number;
  type: 'load';
  source: string;
  /** Component names the program may use. */
  names: string[];
  /** State saved by an earlier Worker, or null to go on in this one. */
  state: string | null;
  /**
   * The source is another program, and not a longer version of the one before.
   * It starts without any state.
   */
  fresh: boolean;
}

export interface CallMessage {
  id: number;
  type: 'call';
  handler: string;
  args: Value[];
}

export type ToWorker = LoadMessage | CallMessage;

export interface Drawing {
  tree: Node;
  /** What the program needs to go on in another Worker. */
  state: string | null;
  /** The state leaves out something that the user may have changed. */
  lossy: boolean;
  /** Texts the program passed to `ask`. */
  asks: string[];
  /** The program wants to be called before the next frame: see `FRAME`. */
  frame: boolean;
}

export interface ReadyMessage {
  type: 'ready';
  protocol: number;
}

export interface ResultMessage {
  id: number;
  /** Missing when nothing could be drawn. */
  drawing?: Drawing;
  error?: Failure;
}

export type FromWorker = ReadyMessage | ResultMessage;
