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

/** Where an object was found: in which other one, or in no other. */
type Place = [parent: object | null, key: string];

const MAX_VALUES = 50_000;

const isPlain = (value: object): value is Record<string, unknown> => {
  if (Array.isArray(value)) return true;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/** The places of all objects and functions in the constants. */
export const findPlaces = (constants: Constants): Map<object, Place> => {
  const places = new Map<object, Place>();
  const queue: object[] = [];
  let left = MAX_VALUES;
  const visit = (value: unknown, parent: object | null, key: string) => {
    left--;
    const isObject = typeof value === 'object' && value !== null;
    if (!isObject && typeof value !== 'function') return;
    if (places.has(value)) return;
    places.set(value, [parent, key]);
    if (isObject && isPlain(value)) queue.push(value);
  };
  for (const [name, value] of constants) visit(value, null, name);
  // Grows while it is read.
  for (const object of queue) {
    for (const [key, item] of Object.entries(object)) {
      if (left <= 0) return places;
      visit(item, object, key);
    }
  }
  return places;
};

/** Functions, class instances and the like, which can't be written down. */
class NotData extends Error {}

type IsElement = (value: unknown) => boolean;

/**
 * JSON with room for what programs keep in state besides plain data. Tagged
 * values are `{ $: tag, v }`; a program's own object with a `$` is wrapped.
 */
const createEncoder = (
  places: Map<object, Place>,
  isElement: IsElement,
  held: unknown[] | undefined,
) => {
  const met = new Map<object, number>();
  let left = MAX_VALUES;
  let isHolding = false;

  /** Something that isn't data goes on as it is, if it stays in this Worker. */
  const hold = (value: unknown) => {
    if (!held || !isHolding) throw new NotData();
    return { $: 'held', v: held.push(value) - 1 };
  };

  const pathTo = (value: object): string[] => {
    const path: string[] = [];
    for (let at: object | null = value; at; ) {
      const [parent, key] = places.get(at) as Place;
      path.unshift(key);
      at = parent;
    }
    return path;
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
    if (places.has(value)) return { $: 'constant', v: pathTo(value) };
    const reference = met.get(value);
    if (reference !== undefined) return { $: 'same', v: reference };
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
  return (value: unknown, mayHold: boolean): unknown => {
    const start = met.size;
    left = MAX_VALUES;
    isHolding = mayHold;
    try {
      return encode(value);
    } catch (error) {
      if (!(error instanceof NotData)) throw error;
      for (const [object, i] of met) if (i >= start) met.delete(object);
      return undefined;
    }
  };
};

const createDecoder = (constants: Constants, held: unknown[]) => {
  const met: object[] = [];
  const add = <T extends object>(value: T): T => {
    met.push(value);
    return value;
  };

  const find = ([name = '', ...keys]: string[]): unknown => {
    let value = constants.get(name);
    for (const key of keys) {
      if (typeof value !== 'object' || value === null) return undefined;
      value = Object.getOwnPropertyDescriptor(value, key)?.value;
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
  places: Map<object, Place>,
  isElement: IsElement,
  { memos = true, held }: { memos?: boolean; held?: unknown[] } = {},
): SavedSlots => {
  const encode = createEncoder(places, isElement, held);
  const saved: unknown[] = [];
  let lossy = false;
  for (const [key, slot] of slots) {
    const { kind, deps } = slot;
    if (kind === 'effect') {
      saved.push([key, kind]);
    } else if (kind === 'memo') {
      // Never held: a function remembers the objects of its own version.
      const value = memos ? encode(slot.value, false) : undefined;
      const inputs = value === undefined ? undefined : encode(deps, false);
      if (inputs !== undefined) saved.push([key, kind, value, inputs]);
    } else {
      const content = contentOf(slot);
      const isChanged = !Object.is(content, slot.first);
      const value = encode(content, isChanged);
      if (value !== undefined) saved.push([key, kind, value]);
      // The program can't make this value again by itself.
      else if (isChanged) lossy = true;
    }
  }
  return { text: JSON.stringify(saved), lossy };
};

/** The state for another Worker. The text is null when it would be too long. */
export const saveSlots = (
  slots: Slots,
  places: Map<object, Place>,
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
      ([key, kind, encoded, inputs]: [
        string,
        Slot['kind'],
        unknown,
        unknown,
      ]) => {
        const content = decode(encoded);
        const value = kind === 'ref' ? { current: content } : content;
        const deps = decode(inputs) as unknown[] | undefined;
        return [key, { kind, value, deps, kept: true }];
      },
    ),
  );
};

/** Copies the slots. Objects inside stay the same, as programs expect. */
export const copySlots = (slots: Slots): Slots =>
  new Map([...slots].map(([key, slot]) => [key, { ...slot }]));
