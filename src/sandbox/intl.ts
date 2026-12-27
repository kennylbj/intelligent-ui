/*
 * QuickJS has no `Intl`, and its `toLocaleString` shows `84967.25726032555`
 * where a browser shows `84,967.257`. So the browser formats and compares for
 * the program. Only numbers and short texts cross the border, both ways.
 */

type Argument = 'number' | 'text' | 'list';

/** What a program can use, and what each method takes. */
const METHODS: Record<string, readonly Argument[]> = {
  'NumberFormat.format': ['number'],
  'NumberFormat.formatToParts': ['number'],
  'NumberFormat.resolvedOptions': [],
  'DateTimeFormat.format': ['number'],
  'DateTimeFormat.formatToParts': ['number'],
  'DateTimeFormat.resolvedOptions': [],
  'RelativeTimeFormat.format': ['number', 'text'],
  'PluralRules.select': ['number'],
  'ListFormat.format': ['list'],
  'Collator.compare': ['text', 'text'],
};

/*
 * The browser runs these methods in one go: no clock and not even the end of
 * the Worker stops them. `new Intl.NumberFormat({ length: 1e15 })` would keep a
 * processor busy for months. So nothing gets in but short, flat values.
 */

const MAX_SETUP = 2000;
/** Enough to sort by. Some texts take quadratic time to compare. */
const MAX_COMPARED = 2000;
const MAX_LIST = 20_000;

const isShort = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 100;

const readLocales = (locales: unknown): string[] | undefined => {
  if (locales === null || locales === undefined) return undefined;
  const list = Array.isArray(locales) ? locales : [locales];
  if (list.length > 20 || !list.every(isShort)) {
    throw new TypeError('Incorrect locale information provided');
  }
  return list;
};

const readOptions = (options: unknown): Record<string, unknown> => {
  if (typeof options !== 'object' || options === null) return {};
  const values = Object.entries(options).filter(
    ([, value]) =>
      isShort(value) || typeof value === 'number' || typeof value === 'boolean',
  );
  return Object.fromEntries(values);
};

const readList = (json: string): string[] => {
  const list: unknown = JSON.parse(json);
  if (!Array.isArray(list)) throw new TypeError('Not a list');
  return list.map(String);
};

export interface Formatter {
  /** The type of each argument. A list comes as JSON. */
  takes: readonly Argument[];
  /** Lists and objects come out as JSON. */
  use(...args: (string | number)[]): string | number;
}

/** Makes one method of `Intl`, such as `NumberFormat.format`. */
export type MakeFormatter = (name: string, setup: string) => Formatter;

/** `setup` is `[locales, options]` as JSON. */
export const createFormatters = (): MakeFormatter => {
  return (name, setup) => {
    const takes = Object.hasOwn(METHODS, name) ? METHODS[name] : undefined;
    if (!takes) throw new TypeError('Unknown format');
    if (setup.length > MAX_SETUP) throw new RangeError('Options too long');
    const [locales, options] = JSON.parse(setup);
    const [kind, method] = name.split('.') as [string, string];
    const formatter = new (Intl as any)[kind](
      readLocales(locales),
      readOptions(options),
    );
    return {
      takes,
      use(...args) {
        const values = args.map((arg, i) => {
          if (typeof arg === 'number') return arg;
          if (takes[i] === 'text') return arg.slice(0, MAX_COMPARED);
          if (arg.length > MAX_LIST) throw new RangeError('List too long');
          return readList(arg);
        });
        const result = formatter[method](...values);
        return typeof result === 'object' ? JSON.stringify(result) : result;
      },
    };
  };
};
