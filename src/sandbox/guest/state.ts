import { LIMITS } from '../../core/limits.js';

/** One hook of one component. */
export interface Slot {
  value?: unknown;
  deps?: unknown[] | undefined;
  /** The user has changed it, so a new version of the source keeps it. */
  touched?: boolean;
  /** Can be computed again, so it is the first to go when state is large. */
  memo?: boolean;
}

export type Slots = Map<string, Slot>;

/** Functions, class instances and the like: only this run can hold them. */
class NotData extends Error {}

type IsElement = (value: unknown) => boolean;

const MAX_VALUES = 50_000;

/**
 * JSON with room for what programs keep in state besides plain data. Tagged
 * values are `{ $: tag, v }`; a program's own object with a `$` is wrapped.
 */
const encoder = (isElement: IsElement) => {
  let left = MAX_VALUES;
  const parents = new Set<object>();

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
    if (isElement(value) || parents.has(value)) throw new NotData();

    parents.add(value);
    let encoded: unknown;
    if (Array.isArray(value)) {
      encoded = Array.from(value, encode);
    } else if (value instanceof Date) {
      encoded = { $: 'date', v: value.getTime() };
    } else if (value instanceof Set) {
      encoded = { $: 'set', v: Array.from(value, encode) };
    } else if (value instanceof Map) {
      encoded = {
        $: 'map',
        v: Array.from(value, ([key, item]) => [encode(key), encode(item)]),
      };
    } else {
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null) throw new NotData();
      const entries = Object.entries(value).map(([key, item]) => [
        key,
        encode(item),
      ]);
      const object = Object.fromEntries(entries);
      encoded = '$' in value ? { $: 'object', v: object } : object;
    }
    parents.delete(value);
    return encoded;
  };
  return encode;
};

const decode = (value: any): unknown => {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(decode);
  switch (value.$) {
    case 'number':
      return Number(value.v);
    case 'undefined':
      return undefined;
    case 'date':
      return new Date(value.v);
    case 'set':
      return new Set(value.v.map(decode));
    case 'map':
      return new Map(
        value.v.map(([key, item]: [unknown, unknown]) => [
          decode(key),
          decode(item),
        ]),
      );
    case 'object':
      return decodeObject(value.v);
    default:
      return decodeObject(value);
  }
};

const decodeObject = (value: object): unknown =>
  Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, decode(item)]),
  );

const write = (slots: Slots, isElement: IsElement): string => {
  const saved: unknown[] = [];
  for (const [key, slot] of slots) {
    try {
      const encode = encoder(isElement);
      saved.push([
        key,
        (slot.touched ? 1 : 0) + (slot.memo ? 2 : 0),
        encode(slot.value),
        encode(slot.deps),
      ]);
    } catch (error) {
      if (!(error instanceof NotData)) throw error;
    }
  }
  return JSON.stringify(saved);
};

/**
 * Writes the slots as text. A slot that isn't data is left out and starts
 * again from its first value. Returns null when the text would be too long.
 */
export const saveSlots = (
  slots: Slots,
  isElement: IsElement,
): string | null => {
  const text = write(slots, isElement);
  if (text.length <= LIMITS.state) return text;
  const small = write(
    new Map([...slots].filter(([, slot]) => !slot.memo)),
    isElement,
  );
  return small.length <= LIMITS.state ? small : null;
};

export const restoreSlots = (text: string): Slots =>
  new Map(
    JSON.parse(text).map(
      ([key, flags, value, deps]: [string, number, unknown, unknown]) => [
        key,
        {
          touched: (flags & 1) > 0,
          memo: (flags & 2) > 0,
          value: decode(value),
          deps: decode(deps) as unknown[] | undefined,
        },
      ],
    ),
  );
