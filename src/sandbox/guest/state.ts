import { LIMITS } from '../../core/limits.js';

/** One hook of one component. */
export interface Slot {
  kind: 'state' | 'ref' | 'memo' | 'effect';
  value?: unknown;
  deps?: unknown[] | undefined;
  /** What a state or a ref held before anything changed it. */
  first?: unknown;
  /**
   * From an earlier version of the program, or from another Worker. Its hook
   * hasn't been called in this run yet.
   */
  kept?: boolean;
}

export type Slots = Map<string, Slot>;

/*
 * The state of a program goes on in a longer version of it, or in another
 * Worker. Both evaluate the program again, which makes its constants anew. So
 * the state is written down, and read again after that: an object that belongs
 * to a constant is written as its place there, `ITEMS[1]`, and becomes the
 * object that the new version has in this place.
 *
 * Programs compare with `===`: `selected` has to stay one of the `rows`. That
 * is why an object that was met before becomes a reference as well. References
 * count the objects in the order in which they are first met.
 */

/** The top-level names of a program with their values. */
export type Constants = Map<string, unknown>;

type Parts = Record<string, unknown>;

/** Where an object was found: in which other one, or in no other. */
interface Place {
  parent: object | null;
  key: string;
  /** What was in it at that time. */
  parts: Parts | null;
}

export type Places = Map<object, Place>;

const MAX_VALUES = 50_000;

const isObject = (value: unknown): value is object =>
  typeof value === 'object' && value !== null;

const isPlain = (value: object): value is Parts => {
  if (Array.isArray(value)) return true;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/** A copy of what an object holds. Null for functions and the like. */
const partsOf = (value: object): Parts | null => {
  let parts: object | null = null;
  if (value instanceof Date) parts = [value.getTime()];
  else if (value instanceof Set) parts = [...value];
  else if (value instanceof Map) parts = [...value].flat();
  else if (Array.isArray(value)) parts = value.slice();
  else if (isPlain(value)) parts = { ...value };
  return parts as Parts | null;
};

/** The places of all objects and functions in the constants. */
export const findPlaces = (constants: Constants): Places => {
  const places: Places = new Map();
  let left = MAX_VALUES;
  const visit = (value: unknown, parent: object | null, key: string) => {
    left--;
    if (!isObject(value) && typeof value !== 'function') return;
    if (places.has(value)) return;
    places.set(value, { parent, key, parts: partsOf(value) });
  };
  for (const [name, value] of constants) visit(value, null, name);
  // Grows while it is read.
  for (const [object, { parts }] of places) {
    for (const [key, item] of Object.entries(parts ?? {})) {
      if (left <= 0) return places;
      visit(item, object, key);
    }
  }
  return places;
};

/**
 * The objects of constants that the program has changed in place, as in
 * `next[1].done = true`, with all that hold one of them. Evaluated again, they
 * would be as they were at first.
 */
const findChanged = (places: Places): Set<object> => {
  const changed = new Set<object>();
  for (const [object, { parts }] of places) {
    if (!parts) continue;
    const now = partsOf(object) ?? {};
    const keys = Object.keys(now);
    if (
      keys.length !== Object.keys(parts).length ||
      keys.some((key) => !Object.is(now[key], parts[key]))
    ) {
      changed.add(object);
    }
  }
  if (changed.size === 0) return changed;

  const holders = new Map<unknown, object[]>();
  for (const [object, { parts }] of places) {
    for (const item of Object.values(parts ?? {})) {
      if (!isObject(item)) continue;
      const list = holders.get(item);
      if (list) list.push(object);
      else holders.set(item, [object]);
    }
  }
  // Grows while it is read.
  for (const object of changed) {
    for (const holder of holders.get(object) ?? []) changed.add(holder);
  }
  return changed;
};

/** Functions, class instances and the like, which can't be written down. */
class NotData extends Error {}

type IsElement = (value: unknown) => boolean;

/** For which values something that isn't data may go on as it is. */
type Holds = 'all' | 'shared' | 'none';

/**
 * JSON with room for what programs keep in state besides plain data. Tagged
 * values are `{ $: tag, v }`; a program's own object with a `$` is wrapped.
 */
const createEncoder = (
  places: Places,
  isElement: IsElement,
  held: unknown[] | undefined,
) => {
  const met = new Map<object, number>();
  let changed: Set<object> | undefined;
  let left = MAX_VALUES;
  let holds: Holds = 'none';
  let hasHeld = false;
  /** The value holds an object of one that was written before. */
  let isShared = false;
  let start = 0;

  /** Something that isn't data goes on as it is, if it stays in this Worker. */
  const hold = (value: unknown) => {
    if (!held || holds === 'none') throw new NotData();
    hasHeld = true;
    return { $: 'held', v: held.push(value) - 1 };
  };

  const pathTo = (value: object): string[] => {
    const path: string[] = [];
    for (let at: object | null = value; at; ) {
      const { parent, key } = places.get(at) as Place;
      path.unshift(key);
      at = parent;
    }
    return path;
  };

  const isAsEvaluated = (value: object): boolean => {
    if (!places.has(value)) return false;
    // Only looked for if the state has something to do with constants.
    changed ??= findChanged(places);
    return !changed.has(value);
  };

  const encode = (value: unknown): unknown => {
    if (--left < 0) throw new NotData();
    switch (typeof value) {
      case 'string':
      case 'boolean':
        return value;
      case 'number':
        return Number.isFinite(value) && !Object.is(value, -0)
          ? value
          : { $: 'number', v: Object.is(value, -0) ? '-0' : String(value) };
      case 'undefined':
        return { $: 'undefined' };
      case 'object':
      case 'function':
        break;
      default:
        return hold(value);
    }
    if (value === null) return null;
    if (isAsEvaluated(value)) return { $: 'constant', v: pathTo(value) };
    const reference = met.get(value);
    if (reference !== undefined) {
      if (reference < start) isShared = true;
      return { $: 'same', v: reference };
    }
    if (typeof value === 'function' || isElement(value)) return hold(value);

    const isList = Array.isArray(value);
    const tag =
      value instanceof Date
        ? 'date'
        : value instanceof Set
          ? 'set'
          : value instanceof Map
            ? 'map'
            : null;
    if (!tag && !isPlain(value)) return hold(value);
    met.set(value, met.size);
    if (isList) return Array.from(value, encode);
    if (tag === 'date') return { $: tag, v: (value as Date).getTime() };
    if (tag === 'set')
      return { $: tag, v: Array.from(value as Set<unknown>, encode) };
    if (tag === 'map') {
      return {
        $: tag,
        v: Array.from(value as Map<unknown, unknown>, ([key, item]) => [
          encode(key),
          encode(item),
        ]),
      };
    }
    const object = Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, encode(item)]),
    );
    return '$' in value ? { $: 'object', v: object } : object;
  };

  /** Returns undefined for something that can't be written down. */
  return (value: unknown, mayHold: Holds): unknown => {
    start = met.size;
    left = MAX_VALUES;
    holds = mayHold;
    hasHeld = false;
    isShared = false;
    try {
      const encoded = encode(value);
      if (holds !== 'shared' || !hasHeld || isShared) return encoded;
    } catch (error) {
      if (!(error instanceof NotData)) throw error;
    }
    for (const [object, i] of met) if (i >= start) met.delete(object);
    return undefined;
  };
};

const createDecoder = (constants: Constants, held: unknown[]) => {
  const met: object[] = [];
  const add = <T extends object>(value: T): T => {
    met.push(value);
    return value;
  };

  const opened = new Map<object, Parts | null>();
  const find = ([name = '', ...keys]: string[]): unknown => {
    let value = constants.get(name);
    for (const key of keys) {
      if (!isObject(value)) return undefined;
      let parts = opened.get(value);
      if (parts === undefined) {
        parts = partsOf(value);
        opened.set(value, parts);
      }
      value = parts && Object.hasOwn(parts, key) ? parts[key] : undefined;
    }
    return value;
  };

  const decode = (value: any): unknown => {
    if (value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) {
      const list: unknown[] = add([]);
      for (const item of value) list.push(decode(item));
      return list;
    }
    switch (value.$) {
      case 'number':
        return Number(value.v);
      case 'undefined':
        return undefined;
      case 'constant':
        return find(value.v);
      case 'held':
        return held[value.v];
      case 'same':
        return met[value.v];
      case 'date':
        return add(new Date(value.v));
      case 'set': {
        const set = add(new Set());
        for (const item of value.v) set.add(decode(item));
        return set;
      }
      case 'map': {
        const map = add(new Map());
        for (const [key, item] of value.v) map.set(decode(key), decode(item));
        return map;
      }
      default: {
        const object = add({});
        const entries = Object.entries(value.$ === 'object' ? value.v : value);
        for (const [key, item] of entries) {
          // Not by assignment, which would treat `__proto__` differently.
          Object.defineProperty(object, key, {
            value: decode(item),
            writable: true,
            enumerable: true,
            configurable: true,
          });
        }
        return object;
      }
    }
  };
  return decode;
};

/** What the hook would show the program: a ref keeps its value inside. */
const contentOf = ({ kind, value }: Slot): unknown =>
  kind === 'ref' ? (value as { current: unknown }).current : value;

export interface SavedSlots {
  text: string;
  /** Something that the user may have changed is missing. */
  lossy: boolean;
}

/**
 * Writes the slots down. What isn't data goes to `held`; without that list it
 * is left out, and its hook starts again.
 */
export const writeSlots = (
  slots: Slots,
  places: Places,
  isElement: IsElement,
  { memos = true, held }: { memos?: boolean; held?: unknown[] } = {},
): SavedSlots => {
  const encode = createEncoder(places, isElement, held);
  const saved: unknown[] = [];
  let lossy = false;
  const rest: [string, Slot][] = [];
  for (const [key, slot] of slots) {
    const { kind, first } = slot;
    const isValue = kind === 'state' || kind === 'ref';
    if (!isValue || Object.is(contentOf(slot), first)) {
      rest.push([key, slot]);
      continue;
    }
    const value = encode(contentOf(slot), 'all');
    if (value !== undefined) saved.push([key, kind, value]);
    // The program can't make this value again by itself.
    else lossy = true;
  }
  // The rest would be the same if the program made it again, except that a
  // changed value may be one of its objects, like the chosen one of the rows.
  for (const [key, slot] of rest) {
    const { kind, deps } = slot;
    if (kind === 'effect') {
      // Without a list, it runs after every drawing anyway.
      if (deps) saved.push([key, kind]);
    } else if (kind === 'memo') {
      // Never held: a function remembers the objects of its own version.
      const value = memos ? encode([slot.value, deps], 'none') : undefined;
      if (value !== undefined) saved.push([key, kind, value]);
    } else {
      const value = encode(contentOf(slot), 'shared');
      if (value !== undefined) saved.push([key, kind, value]);
    }
  }
  return { text: JSON.stringify(saved), lossy };
};

/** The state for another Worker. The text is null when it would be too long. */
export const saveSlots = (
  slots: Slots,
  places: Places,
  isElement: IsElement,
): { text: string | null; lossy: boolean } => {
  for (const memos of [true, false]) {
    const saved = writeSlots(slots, places, isElement, { memos });
    if (saved.text.length <= LIMITS.state) return saved;
  }
  return { text: null, lossy: true };
};

export const readSlots = (
  text: string,
  constants: Constants,
  held: unknown[] = [],
): Slots => {
  const decode = createDecoder(constants, held);
  return new Map(
    JSON.parse(text).map(
      ([key, kind, encoded]: [string, Slot['kind'], unknown]) => {
        const content = decode(encoded);
        const slot: Slot = { kind, value: content, kept: true };
        if (kind === 'ref') slot.value = { current: content };
        if (kind === 'memo') {
          const [value, deps] = content as [unknown, unknown[] | undefined];
          Object.assign(slot, { value, deps });
        }
        return [key, slot];
      },
    ),
  );
};

/** Copies the slots. Objects inside stay the same, as programs expect. */
export const copySlots = (slots: Slots): Slots =>
  new Map([...slots].map(([key, slot]) => [key, { ...slot }]));
