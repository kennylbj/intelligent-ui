import { LIMITS } from '../../core/limits.js';

/** The two functions that lead out of the sandbox, see `../intl.ts`. */
export type MakeFormatter = (name: string, setup: string) => number;
export type UseFormatter = (
  formatter: number,
  ...args: (string | number)[]
) => string | number;

type Options = Record<string, unknown>;

const DATE = ['weekday', 'year', 'month', 'day'];
const TIME = [
  'dayPeriod',
  'hour',
  'minute',
  'second',
  'fractionalSecondDigits',
];
const NUMERIC = {
  date: { year: 'numeric', month: 'numeric', day: 'numeric' },
  time: { hour: 'numeric', minute: 'numeric', second: 'numeric' },
};

/** What the `toLocale…` methods of a date show when nothing else is wanted. */
const withDefaults = (
  options: Options,
  wanted: 'date' | 'time' | 'both',
): Options => {
  if (options.dateStyle || options.timeStyle) return options;
  const has = (parts: string[]) =>
    parts.some((part) => options[part] !== undefined);
  if (wanted === 'date') {
    return has(DATE) ? options : { ...options, ...NUMERIC.date };
  }
  if (wanted === 'time') {
    return has(TIME) ? options : { ...options, ...NUMERIC.time };
  }
  return has(DATE) || has(TIME)
    ? options
    : { ...options, ...NUMERIC.date, ...NUMERIC.time };
};

/** Gives the sandbox `Intl` and the methods that depend on it. */
export const installIntl = (make: MakeFormatter, use: UseFormatter): void => {
  const define = (target: object, name: string, value: unknown) =>
    Object.defineProperty(target, name, {
      value,
      writable: true,
      configurable: true,
    });

  // Making a formatter takes far longer than using one, and programs make the
  // same one again for every cell of a table.
  const made = new Map<string, number>();
  const formatter = (
    name: string,
    locales?: unknown,
    options?: unknown,
  ): number => {
    const key =
      options === undefined && typeof locales !== 'object'
        ? `${name} ${locales}`
        : JSON.stringify([name, locales, options]);
    let id = made.get(key);
    if (id === undefined) {
      id = make(name, JSON.stringify([locales ?? null, options ?? {}]));
      if (made.size >= LIMITS.formats) made.clear();
      made.set(key, id);
    }
    return id;
  };

  const toTime = (value: unknown) =>
    value === undefined ? Date.now() : Number(value);
  const parse = (json: string | number) => JSON.parse(String(json));
  type Method = (id: number, ...args: unknown[]) => unknown;
  const kinds: Record<string, Record<string, Method>> = {
    NumberFormat: {
      format: (id, value) => use(id, Number(value)),
      formatToParts: (id, value) => parse(use(id, Number(value))),
      resolvedOptions: (id) => parse(use(id)),
    },
    DateTimeFormat: {
      format: (id, value) => use(id, toTime(value)),
      formatToParts: (id, value) => parse(use(id, toTime(value))),
      resolvedOptions: (id) => parse(use(id)),
    },
    RelativeTimeFormat: {
      format: (id, value, unit) => use(id, Number(value), String(unit)),
    },
    PluralRules: { select: (id, value) => use(id, Number(value)) },
    ListFormat: {
      format: (id, list) =>
        use(id, JSON.stringify(Array.from(list as [], String))),
    },
    Collator: { compare: (id, a, b) => use(id, String(a), String(b)) },
  };
  const intl = Object.fromEntries(
    Object.entries(kinds).map(([kind, methods]) => [
      kind,
      // Works with and without `new`, which an arrow function would not.
      function create(locales?: unknown, options?: unknown) {
        const entries = Object.entries(methods).map(([name, method], i) => {
          const get = () => formatter(`${kind}.${name}`, locales, options);
          // The first one is made now, so that wrong options throw here.
          if (i === 0) get();
          return [name, (...args: unknown[]) => method(get(), ...args)];
        });
        return Object.fromEntries(entries);
      },
    ]),
  );
  define(globalThis, 'Intl', intl);

  define(
    Number.prototype,
    'toLocaleString',
    function (this: number, locales?: unknown, options?: unknown) {
      const id = formatter('NumberFormat.format', locales, options);
      return use(id, Number(this));
    },
  );
  define(
    BigInt.prototype,
    'toLocaleString',
    function (this: bigint, locales?: unknown, options?: unknown) {
      return Number(this).toLocaleString(locales as string, options as object);
    },
  );
  for (const [name, wanted] of [
    ['toLocaleDateString', 'date'],
    ['toLocaleTimeString', 'time'],
    ['toLocaleString', 'both'],
  ] as const) {
    define(
      Date.prototype,
      name,
      function (this: Date, locales?: unknown, options?: Options) {
        const time = this.getTime();
        if (Number.isNaN(time)) return 'Invalid Date';
        const parts = withDefaults(options ?? {}, wanted);
        return use(formatter('DateTimeFormat.format', locales, parts), time);
      },
    );
  }
  define(
    String.prototype,
    'localeCompare',
    function (
      this: string,
      that: unknown,
      locales?: unknown,
      options?: unknown,
    ) {
      const [a, b] = [String(this), String(that)];
      if (a === b) return 0;
      return use(formatter('Collator.compare', locales, options), a, b);
    },
  );
};
