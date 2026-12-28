import { LIMITS } from '../../core/limits.js';
import {
  type Drawing,
  type ElementRef,
  type ErrorCode,
  type Failure,
  FRAME,
  type HandlerRef,
  type Node,
  type Element as OutputElement,
  type Value,
} from '../../core/protocol.js';
import { SVG_TAGS } from '../../core/svg.js';
import { installIntl, type MakeFormatter, type UseFormatter } from './intl.js';
import {
  type Constants,
  copySlots,
  findPlaces,
  type Places,
  readSlots,
  type Slot,
  type Slots,
  saveSlots,
  writeSlots,
} from './state.js';

/*
 * The part that runs inside QuickJS, together with the model's program: a
 * small React with hooks, whose render returns plain data instead of DOM.
 *
 * The program shares this realm and could change anything in it. Nothing here
 * is a security boundary; the Worker checks every result (see check.ts).
 */

type Component = (props: Record<string, unknown>) => unknown;

type Handler = (...args: unknown[]) => unknown;

const ELEMENT = Symbol('element');
const CONTEXT = Symbol('context');

interface Context {
  [CONTEXT]: true;
  value: unknown;
  Provider: Context;
}

interface GuestElement {
  [ELEMENT]: true;
  type: string | Component | Context;
  key: string | null;
  props: Record<string, unknown>;
  /** The children were written one after the other, and not as one list. */
  many: boolean;
}

interface Effect {
  slot: Slot;
  key: string;
  run: () => unknown;
  deps: unknown[] | undefined;
}

class LimitError extends Error {}

const FRAGMENT = '';
const MAX_VALUES = 200_000;

/** Everything that belongs to the running program. */
interface Run {
  App: Component | null;
  slots: Slots;
  handlers: Map<string, Handler>;
  cleanups: Map<string, () => unknown>;
  /** Setters and dispatchers: the same ones in every drawing, as in React. */
  setters: Map<string, Handler>;
  reducers: Map<string, Handler>;
  /** Where to find the objects of the program's constants. */
  places: Places;
}

const newRun = (): Run => ({
  App: null,
  slots: new Map(),
  handlers: new Map(),
  cleanups: new Map(),
  setters: new Map(),
  reducers: new Map(),
  places: new Map(),
});

let run = newRun();

/**
 * A copy of the run at a drawing. The page may refuse a drawing, and an
 * endless loop ends without passing any `catch`, so going back can't rely on
 * code that runs after the failure.
 */
type Snapshot = Run & { refs: Map<string, unknown> };
/** The drawing on the page, and the one that was sent last. */
let shown: Snapshot | null = null;
let sent: Snapshot | null = null;

/** What one pass over the program collects. */
let pass = {
  handlers: new Map<string, Handler>(),
  effects: [] as Effect[],
  frames: [] as Handler[],
  visited: new Set<string>(),
  nodes: 0,
  values: 0,
};
let owner = '';
let cursor = 0;
let dirty = false;
/** True while an action of the user is being handled. */
let calling = false;
let asks: string[] = [];
let failure: Failure | undefined;

const isElement = (value: unknown): value is GuestElement =>
  typeof value === 'object' && value !== null && ELEMENT in value;

const createElement = (
  type: unknown,
  props: Record<string, unknown> | null,
  ...children: unknown[]
): GuestElement => {
  const { key, ref: _, ...rest } = props ?? {};
  const many = children.length > 1;
  if (many) rest.children = children;
  else if (children.length === 1) rest.children = children[0];
  return {
    [ELEMENT]: true,
    type: type as GuestElement['type'],
    key: key === undefined || key === null ? null : String(key),
    props: rest,
    many,
  };
};

const createContext = (value: unknown): Context => {
  const context = { [CONTEXT]: true, value } as Context;
  context.Provider = context;
  return context;
};

// Hooks

const nextKey = (): string => {
  if (!owner) throw new Error('Hooks can only be used inside a component');
  const key = `${owner}#${cursor++}`;
  pass.visited.add(key);
  return key;
};

/** The slot of a hook. `create` fills a new one. */
const useSlot = (
  kind: Slot['kind'],
  create: () => Omit<Slot, 'kind'>,
): [Slot, string] => {
  const key = nextKey();
  let slot = run.slots.get(key);
  if (slot?.kind !== kind) {
    slot = { kind, ...create() };
    run.slots.set(key, slot);
  }
  return [slot, key];
};

const once = (map: Map<string, Handler>, key: string, make: () => Handler) => {
  let made = map.get(key);
  if (!made) {
    made = make();
    map.set(key, made);
  }
  return made;
};

const useState = (initial?: unknown) => {
  const [slot, key] = useSlot('state', () => {
    const value = typeof initial === 'function' ? initial() : initial;
    return { value, first: value };
  });
  const set = once(run.setters, key, () => (next: unknown) => {
    // Looked up again: the slots may have been restored in the meantime.
    const now = run.slots.get(key);
    if (!now) return;
    const value = typeof next === 'function' ? next(now.value) : next;
    if (Object.is(value, now.value)) return;
    now.value = value;
    dirty = true;
  });
  return [slot.value, set];
};

const useReducer = (
  reducer: (state: unknown, action: unknown) => unknown,
  initial: unknown,
  create?: (initial: unknown) => unknown,
) => {
  const id = `${owner}#${cursor}`;
  const [state, set] = useState(() => (create ? create(initial) : initial)) as [
    unknown,
    Handler,
  ];
  run.reducers.set(id, reducer as Handler);
  const dispatch = once(
    run.setters,
    `${id}:dispatch`,
    () => (action: unknown) =>
      set((current: unknown) => run.reducers.get(id)?.(current, action)),
  );
  return [state, dispatch];
};

const useRef = (initial: unknown) =>
  useSlot('ref', () => ({ value: { current: initial }, first: initial }))[0]
    .value;

const sameDeps = (a: unknown[] | undefined, b: unknown[] | undefined) =>
  a !== undefined &&
  b !== undefined &&
  a.length === b.length &&
  a.every((value, i) => Object.is(value, b[i]));

const useMemo = (create: () => unknown, deps?: unknown[]) => {
  let isNew = false;
  const [slot] = useSlot('memo', () => {
    isNew = true;
    return { value: create(), deps };
  });
  if (!isNew && !sameDeps(slot.deps, deps)) {
    slot.value = create();
    slot.deps = deps;
  }
  return slot.value;
};

const useCallback = (callback: unknown, deps?: unknown[]) =>
  useMemo(() => callback, deps);

const useEffect = (effect: () => unknown, deps?: unknown[]) => {
  const [slot, key] = useSlot('effect', () => ({}));
  if (slot.kept) {
    // It ran before the last drawing, and what it did is in the state.
    slot.kept = false;
    slot.deps = deps;
  } else if (!sameDeps(slot.deps, deps)) {
    pass.effects.push({ slot, key, run: effect, deps });
  }
};

/** Not in React. The page calls it before each frame, see `FRAME`. */
const useFrame = (each: unknown, running: unknown = true) => {
  nextKey();
  if (running && typeof each === 'function') pass.frames.push(each as Handler);
};

const useId = () => `id-${nextKey()}`;

const useContext = (context: Context) => context.value;

// Drawing

const count = () => {
  if (++pass.nodes > LIMITS.nodes) {
    throw new LimitError(`More than ${LIMITS.nodes} elements`);
  }
};

const toData = (
  value: unknown,
  at: string,
  depth: number,
  level: number,
): Value => {
  if (++pass.values > MAX_VALUES) throw new LimitError('Too much data');
  switch (typeof value) {
    case 'string':
    case 'boolean':
      return value;
    case 'number':
      return Number.isFinite(value) ? value : null;
    case 'function':
      // A component can only use the functions that it declares as props.
      if (depth > 0) return null;
      pass.handlers.set(at, value as Handler);
      return { $fn: at } satisfies HandlerRef;
    case 'object':
      break;
    case 'undefined':
      return null;
    default:
      return String(value);
  }
  if (value === null || depth > LIMITS.dataDepth) return null;
  if (isElement(value)) {
    const ref: ElementRef = { $el: drawElement(value, '0', at, level + 1) };
    return ref as unknown as Value;
  }
  if (value instanceof Date) return value.toLocaleString();
  if (value instanceof Map || value instanceof Set) {
    return toData([...value], at, depth, level);
  }
  if (Array.isArray(value)) {
    return value
      .slice(0, LIMITS.items)
      .map((item, i) => toData(item, `${at}.${i}`, depth + 1, level));
  }
  const data: Record<string, Value> = {};
  for (const [key, item] of Object.entries(value)) {
    // These two names mark functions and elements.
    if (item === undefined || key === '$fn' || key === '$el') continue;
    data[key] = toData(item, `${at}.${key}`, depth + 1, level);
  }
  return data;
};

const drawChildren = (
  children: unknown,
  many: boolean,
  path: string,
  level: number,
): Node[] => {
  const nodes: Node[] = [];
  const keys = new Set<string>();
  const add = (child: unknown, position: string) => {
    if (child === null || child === undefined || typeof child === 'boolean') {
      return;
    }
    if (Array.isArray(child) || child instanceof Set || child instanceof Map) {
      [...child].forEach((item, i) => {
        add(item, `${position}.${i}`);
      });
    } else if (isElement(child)) {
      // A key takes the place of the last number, as in React.
      let key =
        child.key === null
          ? position
          : `${position.replace(/\d+$/, '')}$${child.key.replaceAll('/', '//')}`;
      // Another component in the same place is another component.
      if (typeof child.type === 'function') key += `:${child.type.name}`;
      while (keys.has(key)) key += '~';
      keys.add(key);
      nodes.push(drawElement(child, key, `${path}/${key}`, level));
    } else if (typeof child !== 'object' && typeof child !== 'function') {
      count();
      nodes.push(String(child));
    }
  };
  // A list that is the only child is numbered like one among others, so that
  // it stays the same list when a growing program gets another child.
  if (many) {
    (children as unknown[]).forEach((child, i) => {
      add(child, String(i));
    });
  } else {
    add(children, '0');
  }
  return nodes;
};

const drawComponent = (
  type: Component,
  props: Record<string, unknown>,
  path: string,
  level: number,
): Node[] => {
  const outer = { owner, cursor, effects: pass.effects };
  // Never empty, not even for the outermost component.
  owner = `${path}:`;
  cursor = 0;
  pass.effects = [];
  try {
    const drawn = type(props);
    const own = pass.effects;
    pass.effects = [];
    const nodes = drawChildren(drawn, false, owner, level + 1);
    // Effects of the children run first, as in React.
    outer.effects.push(...pass.effects, ...own);
    return nodes;
  } finally {
    owner = outer.owner;
    cursor = outer.cursor;
    pass.effects = outer.effects;
  }
};

/** One click runs one action anyway, so there is nothing to stop. */
const CLICK = Object.freeze({
  stopPropagation: () => {},
  preventDefault: () => {},
});

const drawElement = (
  element: GuestElement,
  key: string,
  path: string,
  level: number,
): OutputElement => {
  count();
  if (level > LIMITS.elementDepth) {
    throw new LimitError(`More than ${LIMITS.elementDepth} levels of elements`);
  }
  const { type, props, many } = element;

  if (typeof type === 'function') {
    return { t: FRAGMENT, k: key, c: drawComponent(type, props, path, level) };
  }
  if (typeof type === 'object' && type !== null && CONTEXT in type) {
    const outer = type.value;
    type.value = props.value;
    try {
      const nodes = drawChildren(props.children, many, path, level + 1);
      return { t: FRAGMENT, k: key, c: nodes };
    } finally {
      type.value = outer;
    }
  }
  if (typeof type !== 'string') {
    throw new TypeError(`Not a component: ${String(type)}`);
  }

  const { children, ...rest } = props;
  const data: Record<string, Value> = {};
  for (const [name, value] of Object.entries(rest)) {
    if (value === undefined) continue;
    // The click on a shape comes with an event, unlike that on a component.
    const isShapeClick =
      name === 'onClick' && typeof value === 'function' && SVG_TAGS.has(type);
    data[name] = toData(
      isShapeClick ? () => value(CLICK) : value,
      `${path}@${name}`,
      0,
      level,
    );
  }
  return {
    t: type,
    k: key,
    p: data,
    c: drawChildren(children, many, path, level + 1),
  };
};

const runEffects = () => {
  for (const { slot, key, run: effect, deps } of pass.effects) {
    run.cleanups.get(key)?.();
    run.cleanups.delete(key);
    slot.deps = deps;
    const cleanup = effect();
    if (typeof cleanup === 'function') {
      run.cleanups.set(key, cleanup as () => unknown);
    }
  }
};

/** Components that are gone lose their state, as in React. */
const forgetUnmounted = () => {
  for (const key of [...run.slots.keys()]) {
    if (pass.visited.has(key)) continue;
    run.cleanups.get(key)?.();
    run.cleanups.delete(key);
    run.slots.delete(key);
    run.setters.delete(key);
  }
};

/** Draws until the program stops changing its own state. */
const draw = (): Node => {
  if (!run.App) throw new Error('Nothing to draw');
  const app = createElement(run.App, null);
  let tree: Node = '';
  for (let round = 0; round <= LIMITS.rerenders; round++) {
    dirty = false;
    owner = '';
    cursor = 0;
    pass = {
      handlers: new Map(),
      effects: [],
      frames: [],
      visited: new Set(),
      nodes: 0,
      values: 0,
    };
    tree = drawElement(app, '0', '', 0);
    if (!dirty) runEffects();
    if (!dirty) forgetUnmounted();
    if (!dirty) break;
  }
  run.handlers = pass.handlers;
  const { frames } = pass;
  if (frames.length > 0) {
    run.handlers.set(FRAME, (dt) => {
      for (const each of frames) each(dt);
    });
  }
  return tree;
};

const describe = (error: unknown, code: ErrorCode): Failure => {
  // Without any memory left, QuickJS throws null.
  if (error === null) return { code: 'limit', message: 'Out of memory' };
  let message = 'Unknown error';
  try {
    message =
      error instanceof Error
        ? `${error.name}: ${error.message}`
        : String(error);
  } catch {
    // An error that can't even be printed.
  }
  const limit = error instanceof LimitError || /out of memory/.test(message);
  return { code: limit ? 'limit' : code, message: message.slice(0, 500) };
};

const takeSnapshot = (): Snapshot => ({
  ...run,
  slots: copySlots(run.slots),
  cleanups: new Map(run.cleanups),
  refs: new Map(
    [...run.slots]
      .filter(([, slot]) => slot.kind === 'ref')
      .map(([key, { value }]) => [
        key,
        (value as { current: unknown }).current,
      ]),
  ),
});

/** Whatever was sent last is on the page by now, unless `recover` was called. */
const begin = () => {
  shown = sent ?? shown;
  sent = null;
  failure = undefined;
  asks = [];
};

const finish = (tree: Node): string => {
  sent = takeSnapshot();
  const { text, lossy } = saveSlots(run.slots, run.places, isElement);
  const drawing: Drawing = {
    tree,
    state: text,
    lossy,
    asks: asks.splice(0),
    frame: run.handlers.has(FRAME),
  };
  return JSON.stringify({ drawing, error: failure });
};

const fail = (error: unknown, code: ErrorCode): string =>
  JSON.stringify({ error: describe(error, code) });

/**
 * Goes back to the drawing on the page, after a change that can't be drawn.
 * Called by the Worker after every answer without a drawing.
 */
export const recover = (): void => {
  sent = null;
  calling = false;
  owner = '';
  if (!shown) {
    run = newRun();
    return;
  }
  run = {
    ...shown,
    slots: copySlots(shown.slots),
    cleanups: new Map(shown.cleanups),
  };
  for (const [key, current] of shown.refs) {
    const ref = run.slots.get(key)?.value as { current: unknown } | undefined;
    if (ref) ref.current = current;
  }
};

type Program = (
  module: { exports: { default?: unknown } },
  exports: object,
  require: (name: string) => unknown,
) => void;

/**
 * Starts a program. `fresh` says that it isn't a longer version of the one
 * before; otherwise it goes on with the state at hand, or with `state`, which
 * was saved in another Worker.
 */
export const load = (
  program: Program,
  names: string[],
  state: string | null,
  fresh: boolean,
): string => {
  begin();
  try {
    const before = run;
    run = newRun();
    const module: { exports: { default?: unknown } } = { exports: {} };
    // Whatever a program imports, it gets React and the components.
    const library = {
      ...React,
      ...Object.fromEntries(names.map((name) => [name, name])),
    };
    // See compile.ts.
    const constants: Constants = new Map();
    const registry = {
      default: {
        register: (value: unknown, name: string) => constants.set(name, value),
      },
      leaveModule: quiet,
    };
    program(module, module.exports, (name) =>
      name === 'react-hot-loader' ? registry : library,
    );
    if (typeof module.exports.default !== 'function') {
      return fail(new Error('No component to draw'), 'compile');
    }
    run.App = module.exports.default as Component;
    run.places = findPlaces(constants);

    if (state !== null) {
      run.slots = readSlots(state, constants);
    } else if (!fresh) {
      const held: unknown[] = [];
      const { slots, places, cleanups, setters } = before;
      const { text } = writeSlots(slots, places, isElement, { held });
      run.slots = readSlots(text, constants, held);
      run.cleanups = new Map(cleanups);
      run.setters = new Map(setters);
    }
    return finish(draw());
  } catch (error) {
    return fail(error, 'render');
  }
};

/** Runs a handler. `settle` draws the result. */
export const call = (handler: string, args: string): void => {
  begin();
  calling = true;
  const report = (error: unknown) => {
    failure = describe(error, 'handler');
  };
  try {
    const result = run.handlers.get(handler)?.(...JSON.parse(args));
    if (result instanceof Promise) result.then(undefined, report);
  } catch (error) {
    report(error);
  }
};

export const settle = (): string => {
  calling = false;
  try {
    return finish(draw());
  } catch (error) {
    return fail(error, 'render');
  }
};

const quiet = () => {};

const startTransition = (change: Handler): void => {
  change();
};

const React = {
  createElement,
  createContext,
  Fragment: FRAGMENT,
  // Only there to save work, which is no concern for programs of this size.
  memo: (component: unknown) => component,
  forwardRef: (draw: Handler) => (props: unknown) => draw(props, null),
  useState,
  useReducer,
  useRef,
  useMemo,
  useCallback,
  useEffect,
  useLayoutEffect: useEffect,
  useFrame,
  useId,
  useContext,
  useDeferredValue: (value: unknown) => value,
  useTransition: () => [false, startTransition],
  startTransition,
};

/** Called once, before any program. */
export const install = (make: MakeFormatter, use: UseFormatter): void => {
  installIntl(make, use);
  Object.assign(globalThis, React, {
    React,
    console: {
      log: quiet,
      info: quiet,
      warn: quiet,
      error: quiet,
      debug: quiet,
    },
    /** Puts a text into the user's message box. Works only during a click. */
    ask: (text: unknown) => {
      // Only the last text of a click counts.
      if (calling) asks = [String(text)];
    },
  });
};
