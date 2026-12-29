import { enHints } from './locale/en.js';
import { zhHints } from './locale/zh/text.js';
import { toPlain } from './read.js';

/** Puts commas into a number that is written as text: 1234.5 is 1,234.5. */
export const groupDigits = (text: string): string =>
  text.replace(
    /^(-?)(\d+)/,
    (_, sign: string, whole: string) =>
      sign + whole.replace(/\B(?=(\d{3})+$)/g, ','),
  );

/** Signs that stand before their amount: $ and US$. */
const MONEY = /^[A-Z]{0,2}[$\u20ac\u00a3\u00a5\uffe5]$/;

/** What comes before a unit, and the unit: 45 and %, but $1,200 and nothing. */
export const splitUnit = (figure: string, unit: string): [string, string] =>
  MONEY.test(unit) && /^-?\d/.test(figure)
    ? [figure.replace(/^-?/, (sign) => sign + unit), '']
    : [figure, unit];

/** A figure with its unit, as one text. */
export const joinUnit = (
  figure: string,
  unit: string,
  gap: (unit: string) => string,
): string => {
  const [before, after] = splitUnit(figure, unit);
  return `${before}${after && gap(after)}${after}`;
};

/** How many digits a number has behind its point. */
export const decimalsOf = (number: number | string): number =>
  String(number).split('.')[1]?.length ?? 0;

/** A figure as programs write it: 1,200, -0.8%, $12.50 or 12 months. */
const FIGURE =
  /^[-+\u2212]?\s?[$\u00a5\u20ac\u00a3]?\s?\d[\d,]*(\.\d+)?\s?([%\u2030\u00b0]|[\p{L}/]{0,6})$/u;
/** Longer texts aren't figures, and aren't worth looking at. */
const LONGEST = 40;

const isFigure = (value: unknown): boolean =>
  typeof value === 'number' ||
  (typeof value === 'string' && value.length <= LONGEST && FIGURE.test(value));

const isYear = (value: unknown): boolean =>
  Number.isInteger(value) && Number(value) >= 1900 && Number(value) <= 2100;

/** `orderId` has a word that says it is an id. */
const toWords = (name: unknown): string =>
  toPlain(name)
    .slice(0, LONGEST)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ');

/**
 * Whether the digits of a column stand for something else than an amount. The
 * language of the program isn't always the one of the page.
 */
const isCode = (names: unknown[]): boolean =>
  names
    .map(toWords)
    .some((name) => enHints.codes.test(name) || zhHints.codes.test(name));

/** Whether the numbers under these names may be written with commas. */
export const areAmounts = (numbers: unknown[], names: unknown[]): boolean =>
  !(numbers.length > 0 && numbers.every(isYear)) && !isCode(names);

/** More rows than this don't tell more about a column. */
const ENOUGH = 200;
const NONE = new Set<unknown>([undefined, null, '', '-', '\u2014']);

/** Whether a column of a table holds figures, which line up at their end. */
export const areFigures = (values: unknown[]): boolean => {
  const given = values.slice(0, ENOUGH).filter((value) => !NONE.has(value));
  return given.length > 0 && given.every(isFigure);
};

/** Months, quarters and numbered things are read from left to right. */
export const isInOrder = (names: string[]): boolean =>
  names.filter(
    (name) =>
      /\d/.test(name) ||
      enHints.ordered.test(name) ||
      zhHints.ordered.test(name),
  ).length >
  names.length / 2;
