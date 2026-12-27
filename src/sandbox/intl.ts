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

const MAX_SETUP = 2000;
const MAX_TEXT = 20_000;
const MAX_FORMATTERS = 200;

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
  let made = 0;
  return (name, setup) => {
    const takes = Object.hasOwn(METHODS, name) ? METHODS[name] : undefined;
    if (!takes) throw new TypeError('Unknown format');
    if (setup.length > MAX_SETUP) throw new RangeError('Options too long');
    if (++made > MAX_FORMATTERS) throw new RangeError('Too many formats');
    const [locales, options] = JSON.parse(setup);
    const [kind, method] = name.split('.') as [string, string];
    const formatter = new (Intl as any)[kind](locales ?? undefined, options);
    return {
      takes,
      use(...args) {
        for (const arg of args) {
          if (typeof arg === 'string' && arg.length > MAX_TEXT) {
            throw new RangeError('Text too long');
          }
        }
        const result = formatter[method](
          ...(takes[0] === 'list' ? [JSON.parse(String(args[0]))] : args),
        );
        return typeof result === 'object' ? JSON.stringify(result) : result;
      },
    };
  };
};
