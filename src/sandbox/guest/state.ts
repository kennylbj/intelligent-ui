import { LIMITS } from '../../core/limits.js';

/** One hook of one component. */
export interface Slot {
  kind: 'state' | 'ref' | 'memo' | 'effect';
  value?: unknown;
  deps?: unknown[] | undefined;
  /** The value of a ref or a state before anything changed it. */
  first?: unknown;
  /**
   * From an earlier version of the program, or from another Worker. Its hook
   * hasn't been called in this run yet.
   */
  kept?: boolean;
}

export type Slots = Map<string, Slot>;

/** Functions, class instances and the like: only this run can hold them. */
class NotData extends Error {}

type IsElement = (value: unknown) => boolean;

const MAX_VALUES = 50_000;

/**
 * JSON with room for what programs keep in state besides plain data. Tagged
 * values are `{ $: tag, v }`; a program's own object with a `$` is wrapped.
 *
 * An object that was met before becomes a reference, because programs compare
 * with `===`: `selected` has to stay one of the `rows`. References count the
 * objects in the order in which they are first met.
 */
const createEncoder = (isElement: IsElement) => {
  const met = new Map<object, number>();
  let left = MAX_VALUES;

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
        break;
      default:
        throw new NotData();
    }
    if (value === null) return null;
    const reference = met.get(value);
    if (reference !== undefined) return { $: 'same', v: reference };
    if (isElement(value)) throw new NotData();
    met.set(value, met.size);

    if (Array.isArray(value)) return Array.from(value, encode);
    if (value instanceof Date) return { $: 'date', v: value.getTime() };
    if (value instanceof Set) return { $: 'set', v: Array.from(value, encode) };
    if (value instanceof Map) {
      return {
        $: 'map',
        v: Array.from(value, ([key, item]) => [encode(key), encode(item)]),
      };
    }
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) throw new NotData();
    const object = Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, encode(item)]),
    );
    return '$' in value ? { $: 'object', v: object } : object;
  };

  /** Returns undefined for something that isn't data. */
  return (value: unknown): unknown => {
    const start = met.size;
    left = MAX_VALUES;
    try {
      return encode(value);
    } catch (error) {
      if (!(error instanceof NotData)) throw error;
      for (const [object, i] of met) if (i >= start) met.delete(object);
      return undefined;
    }
  };
};

const createDecoder = () => {
  const met: object[] = [];
  const add = <T extends object>(value: T): T => {
    met.push(value);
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

const write = (slots: Slots, isElement: IsElement, memos: boolean) => {
  const encode = createEncoder(isElement);
  const saved: unknown[] = [];
  let lossy = false;
  for (const [key, slot] of slots) {
    if (slot.kind === 'effect') {
      saved.push([key, slot.kind]);
    } else if (slot.kind !== 'memo' || memos) {
      const content = contentOf(slot);
      const encoded = encode(content);
      if (encoded !== undefined) {
        saved.push([key, slot.kind, encoded]);
      } else if (slot.kind !== 'memo' && !Object.is(content, slot.first)) {
        // The program can't make this value again by itself.
        lossy = true;
      }
    }
  }
  return { text: JSON.stringify(saved), lossy };
};

export interface SavedSlots {
  /** Null when it would be too long. */
  text: string | null;
  /** Something that the user may have changed is missing. */
  lossy: boolean;
}

export const saveSlots = (slots: Slots, isElement: IsElement): SavedSlots => {
  for (const memos of [true, false]) {
    const saved = write(slots, isElement, memos);
    if (saved.text.length <= LIMITS.state) return saved;
  }
  return { text: null, lossy: true };
};

export const restoreSlots = (text: string): Slots => {
  const decode = createDecoder();
  return new Map(
    JSON.parse(text).map(
      ([key, kind, encoded]: [string, Slot['kind'], unknown]) => {
        const content = decode(encoded);
        const value = kind === 'ref' ? { current: content } : content;
        return [key, { kind, value }];
      },
    ),
  );
};

/** Copies the slots. Objects inside stay the same, as programs expect. */
export const copySlots = (slots: Slots): Slots =>
  new Map([...slots].map(([key, slot]) => [key, { ...slot }]));

/**
 * Whether two values have the same content. Functions and elements of two
 * versions of a program can't be compared and count as the same. Notes in
 * `pairs` which object of `b` stands for which one of `a`.
 */
export const alike = (
  a: unknown,
  b: unknown,
  pairs: Map<object, object>,
  depth = 0,
): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a === 'function') return typeof b === 'function';
  if (
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    a === null ||
    b === null ||
    depth > 20 ||
    Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)
  ) {
    return false;
  }
  let same: boolean;
  if (a instanceof Date) {
    same = a.getTime() === (b as Date).getTime();
  } else if (a instanceof Set || a instanceof Map) {
    same = alike([...a], [...(b as Set<unknown>)], pairs, depth + 1);
  } else {
    const [mine, others] = [a, b] as Record<string, unknown>[];
    const keys = Object.keys(a);
    same = keys.length === Object.keys(b).length;
    for (const key of keys) {
      if (!Object.hasOwn(b, key)) same = false;
      // Goes on after a difference, to find the parts that are the same.
      else if (!alike(mine?.[key], others?.[key], pairs, depth + 1))
        same = false;
    }
  }
  if (same) pairs.set(a, b);
  return same;
};

/**
 * Puts the new objects in the place of the old ones, wherever the state still
 * holds an old one: `selected` has to be one of the `rows` that are drawn now.
 * Returns whether there were any.
 */
export const relink = (slots: Slots, pairs: Map<object, object>): boolean => {
  const met = new Set<object>(pairs.values());
  let found = false;
  const renew = (value: unknown): unknown => {
    if (typeof value !== 'object' || value === null) return value;
    const next = pairs.get(value);
    if (next) {
      found = true;
      return next;
    }
    if (met.has(value) || Object.isFrozen(value)) return value;
    met.add(value);
    if (value instanceof Set) {
      const items = [...value].map(renew);
      value.clear();
      for (const item of items) value.add(item);
    } else if (value instanceof Map) {
      const entries = [...value].map(([key, item]) => [
        renew(key),
        renew(item),
      ]);
      value.clear();
      for (const [key, item] of entries) value.set(key, item);
    } else {
      const proto = Object.getPrototypeOf(value);
      if (Array.isArray(value) || proto === Object.prototype) {
        const object = value as Record<string, unknown>;
        for (const [key, item] of Object.entries(object)) {
          const other = renew(item);
          if (other !== item) object[key] = other;
        }
      }
    }
    return value;
  };
  for (const slot of slots.values()) {
    slot.value = renew(slot.value);
    slot.deps = renew(slot.deps) as unknown[] | undefined;
  }
  return found;
};
