import { LIMITS } from '../core/limits.js';
import { lettersIn } from '../core/text.js';
import type { SizeOf } from '../kit/defineKit.js';
import { toList } from './read.js';

/** How much the components draw at most, whatever a program asks for. */
export const MOST = {
  /** Rows on one page of a table. */
  rows: 15,
  columns: 50,
  /** Characters in one cell, and in all cells of a row together. */
  cell: 500,
  line: 5000,
  steps: 100,
  /** Characters of a title, a label or a unit. */
  label: 200,
  tabs: 50,
  /** Rows of data in a chart, its series, and both multiplied. */
  points: 1000,
  series: 20,
  marks: 5000,
} as const;

/** The text in the fields of a list. Elements in them count when drawn. */
const sizedText = (list: unknown[]) =>
  list
    .flatMap((item) => Object.values(item ?? {}))
    .map((field) =>
      Math.min(
        MOST.cell,
        lettersIn(field, () => 0),
      ),
    )
    .reduce((sum, letters) => sum + letters, 0) / LIMITS.sizedText;

const count = (value: unknown, most: number) => toList(value, most).length;

/** Components that draw much from little data. */
export const sizes = {
  // A cell is two elements.
  Table: ({ columns, rows }) =>
    10 +
    2 * count(columns, MOST.columns) * (1 + count(rows, MOST.rows)) +
    sizedText(toList(rows, MOST.rows)),
  Steps: ({ items }) =>
    10 + 3 * count(items, MOST.steps) + sizedText(toList(items, MOST.steps)),
  // A few options are drawn at once. More of them are drawn when the list
  // opens, and only those in view.
  Select: ({ options }) => LIMITS.defaultSize + 4 * count(options, 5),
  // A canvas takes about a megabyte of memory, or several on a sharp screen.
  // The names of a pie or of the series are elements of their own.
  Chart: ({ data, y }) => {
    const series = count(y, MOST.series) || 1;
    const marks = count(data, MOST.points) * series;
    return 130 + 3 * series + Math.min(marks, MOST.marks) / 10;
  },
} satisfies Record<string, SizeOf>;
