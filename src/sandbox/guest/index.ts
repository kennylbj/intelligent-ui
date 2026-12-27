import { LIMITS } from '../../core/limits.js';
import type {
  Drawing,
  ElementRef,
  ErrorCode,
  Failure,
  HandlerRef,
  Node,
  Element as OutputElement,
  Value,
} from '../../core/protocol.js';
import { installFormatting } from './format.js';
import { restoreSlots, type Slot, type Slots, saveSlots } from './state.js';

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

interface GuestElement {
  [ELEMENT]: true;
  type: string | Component;
  key: string | null;
  props: Record<string, unknown>;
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

let App: Component | null = null;
let slots: Slots = new Map();
let handlers = new Map<string, Handler>();
const cleanups = new Map<string, () => unknown>();

/** What one pass over the program collects. */
let pass = {
  handlers: new Map<string, Handler>(),
  effects: [] as Effect[],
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
/** State at the last drawing that worked. */
let saved: string | null = null;

const isElement = (value: unknown): value is GuestElement =>
  typeof value === 'object' && value !== null && ELEMENT in value;

const createElement = (
  type: unknown,
  props: Record<string, unknown> | null,
  ...children: unknown[]
): GuestElement => {
  const { key, ref: _, ...rest } = props ?? {};
  if (children.length === 1) rest.children = children[0];
  else if (children.length > 1) rest.children = children;
  return {
    [ELEMENT]: true,
    type: type as string | Component,
    key: key === undefined || key === null ? null : String(key),
    props: rest,
  };
};

// Hooks

const useSlot = (create: () => Slot): [Slot, string] => {
  if (!owner) throw new Error('Hooks can only be used inside a component');
  const key = `${owner}#${cursor++}`;
  pass.visited.add(key);
  let slot = slots.get(key);
  if (!slot) {
    slot = create();
    slots.set(key, slot);
  }
  return [slot, key];
};

const sameDeps = (a: unknown[] | undefined, b: unknown[] | undefined) =>
  a !== undefined &&
  b !== undefined &&
  a.length === b.length &&
  a.every((value, i) => Object.is(value, b[i]));

const useState = (initial?: unknown) => {
  const [, key] = useSlot(() => ({
    value: typeof initial === 'function' ? initial() : initial,
  }));
  const set = (next: unknown) => {
    // Looked up again: the slots may have been restored in the meantime.
    const slot = slots.get(key);
    if (!slot) return;
    const value = typeof next === 'function' ? next(slot.value) : next;
    if (Object.is(value, slot.value)) return;
    slot.value = value;
    if (calling) slot.touched = true;
    dirty = true;
  };
  return [slots.get(key)?.value, set];
};

const useReducer = (
  reducer: (state: unknown, action: unknown) => unknown,
  initial: unknown,
  create?: (initial: unknown) => unknown,
) => {
  const [state, set] = useState(() => (create ? create(initial) : initial)) as [
    unknown,
    (next: unknown) => void,
  ];
  return [
    state,
    (action: unknown) => set((current: unknown) => reducer(current, action)),
  ];
};

const useRef = (initial: unknown) =>
  useSlot(() => ({ value: { current: initial } }))[0].value;

const useMemo = (create: () => unknown, deps?: unknown[]) => {
  const [slot] = useSlot(() => ({ memo: true }));
  if (!('value' in slot) || !sameDeps(slot.deps, deps)) {
    slot.value = create();
    slot.deps = deps;
  }
  return slot.value;
};

const useCallback = (callback: unknown, _deps?: unknown[]) => {
  cursor++;
  return callback;
};

const useEffect = (run: () => unknown, deps?: unknown[]) => {
  const [slot, key] = useSlot(() => ({}));
  if (!sameDeps(slot.deps, deps)) pass.effects.push({ slot, key, run, deps });
};

const useId = () => `id-${useSlot(() => ({}))[1]}`;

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
  if (value instanceof Map) return toData([...value], at, depth, level);
  if (value instanceof Set) return toData([...value], at, depth, level);
  if (Array.isArray(value)) {
    return value
      .slice(0, LIMITS.items)
      .map((item, i) => toData(item, `${at}.${i}`, depth + 1, level));
  }
  const data: Record<string, Value> = {};
  for (const [key, item] of Object.entries(value)) {
    if (item !== undefined)
      data[key] = toData(item, `${at}.${key}`, depth + 1, level);
  }
  return data;
};

const drawChildren = (
  children: unknown,
  path: string,
  level: number,
): Node[] => {
  const nodes: Node[] = [];
  const keys = new Set<string>();
  const add = (child: unknown, position: string) => {
    if (child === null || child === undefined || typeof child === 'boolean') {
      return;
    }
    if (Array.isArray(child)) {
      child.forEach((item, i) => {
        add(item, `${position}.${i}`);
      });
    } else if (isElement(child)) {
      // A key takes the place of the last number, as in React.
      let key =
        child.key === null
          ? position
          : `${position.replace(/\d+$/, '')}$${child.key.replaceAll('/', '//')}`;
      while (keys.has(key)) key += '~';
      keys.add(key);
      nodes.push(drawElement(child, key, `${path}/${key}`, level));
    } else if (typeof child !== 'object' && typeof child !== 'function') {
      count();
      nodes.push(String(child));
    }
  };
  if (Array.isArray(children)) {
    children.forEach((child, i) => {
      add(child, String(i));
    });
  } else {
    add(children, '0');
  }
  return nodes;
};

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
  const { type, props } = element;

  if (typeof type === 'function') {
    const outer = { owner, cursor };
    owner = `${path}:${type.name || 'Component'}`;
    cursor = 0;
    try {
      const drawn = type(props);
      return { t: FRAGMENT, k: key, c: drawChildren(drawn, owner, level + 1) };
    } finally {
      owner = outer.owner;
      cursor = outer.cursor;
    }
  }
  if (typeof type !== 'string') {
    throw new TypeError(`Not a component: ${String(type)}`);
  }

  const { children, ...rest } = props;
  const data: Record<string, Value> = {};
  for (const [name, value] of Object.entries(rest)) {
    if (value !== undefined)
      data[name] = toData(value, `${path}@${name}`, 0, level);
  }
  return {
    t: type,
    k: key,
    p: data,
    c: drawChildren(children, path, level + 1),
  };
};

const runEffects = () => {
  for (const { slot, key, run, deps } of pass.effects) {
    cleanups.get(key)?.();
    cleanups.delete(key);
    slot.deps = deps;
    const cleanup = run();
    if (typeof cleanup === 'function') {
      cleanups.set(key, cleanup as () => unknown);
    }
  }
};

/** Draws until the program stops changing its own state. */
const draw = (): Node => {
  if (!App) throw new Error('Nothing to draw');
  let tree: Node = '';
  for (let round = 0; round <= LIMITS.rerenders; round++) {
    dirty = false;
    owner = '';
    cursor = 0;
    pass = {
      handlers: new Map(),
      effects: [],
      visited: new Set(),
      nodes: 0,
      values: 0,
    };
    tree = drawElement(createElement(App, null), '0', '', 0);
    if (!dirty) runEffects();
    if (!dirty) break;
  }
  handlers = pass.handlers;
  return tree;
};

/** Components that are gone lose their state, as in React. */
const forgetUnmounted = () => {
  for (const key of [...slots.keys()]) {
    if (pass.visited.has(key)) continue;
    cleanups.get(key)?.();
    cleanups.delete(key);
    slots.delete(key);
  }
};

const describe = (error: unknown, code: ErrorCode): Failure => {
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

const finish = (tree: Node): string => {
  saved = saveSlots(slots, isElement);
  const drawing: Drawing = { tree, state: saved, asks: asks.splice(0) };
  return JSON.stringify({ drawing, error: failure });
};

const fail = (error: unknown, code: ErrorCode): string =>
  JSON.stringify({ error: describe(error, code) });

type Program = (
  module: { exports: { default?: unknown } },
  exports: object,
  require: () => unknown,
) => void;

/** Starts a program, or a newer version of the running one. */
export const load = (
  program: Program,
  names: string[],
  state: string | null,
  resume: boolean,
): string => {
  const before = { App, slots };
  failure = undefined;
  asks = [];
  try {
    const previous = state === null ? slots : restoreSlots(state);
    slots = new Map([...previous].filter(([, slot]) => resume || slot.touched));
    cleanups.clear();

    const module: { exports: { default?: unknown } } = { exports: {} };
    // Whatever a program imports, it gets React and the components.
    const library = {
      ...React,
      ...Object.fromEntries(names.map((name) => [name, name])),
    };
    program(module, module.exports, () => library);
    if (typeof module.exports.default !== 'function') {
      App = before.App;
      slots = before.slots;
      return fail(new Error('No component to draw'), 'compile');
    }
    App = module.exports.default as Component;
    return finish(draw());
  } catch (error) {
    ({ App, slots } = before);
    return fail(error, 'render');
  }
};

/** Runs a handler. `settle` draws the result. */
export const call = (handler: string, args: string): void => {
  failure = undefined;
  asks = [];
  calling = true;
  try {
    handlers.get(handler)?.(...JSON.parse(args));
  } catch (error) {
    failure = describe(error, 'handler');
  }
};

export const settle = (): string => {
  calling = false;
  try {
    const tree = draw();
    forgetUnmounted();
    return finish(tree);
  } catch (error) {
    return fail(error, 'render');
  }
};

/**
 * Goes back to the last drawing, after a change that can't be drawn. The page
 * still shows that drawing, and its handlers are still the current ones.
 */
export const recover = (): void => {
  if (saved !== null) slots = restoreSlots(saved);
};

const React = {
  createElement,
  Fragment: FRAGMENT,
  useState,
  useReducer,
  useRef,
  useMemo,
  useCallback,
  useEffect,
  useLayoutEffect: useEffect,
  useId,
};

installFormatting();

const quiet = () => {};

Object.assign(globalThis, React, {
  React,
  console: { log: quiet, info: quiet, warn: quiet, error: quiet, debug: quiet },
  /** Puts a text into the user's message box. Works only during a click. */
  ask: (text: unknown) => {
    if (calling) asks.push(String(text).slice(0, LIMITS.ask));
  },
});
