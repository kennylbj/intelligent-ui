import { LIMITS } from '../core/limits.js';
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

/** Characters in the data, with no more than `most` of each text. */
const lengthOf = (value: unknown, most: number): number => {
  if (typeof value === 'string') return Math.min(value.length, most);
  if (typeof value !== 'object' || value === null || '$el' in value) return 0;
  return Object.values(value).reduce(
    (sum: number, item) => sum + lengthOf(item, most),
    0,
  );
};
const sizedText = (value: unknown, most: number) =>
  lengthOf(value, most) / LIMITS.sizedText;

const count = (value: unknown, most: number) => toList(value, most).length;

/** Components that draw much from little data. */
export const sizes = {
  Table: ({ columns, rows }) =>
    10 +
    count(columns, MOST.columns) * (1 + count(rows, MOST.rows)) +
    sizedText(toList(rows, MOST.rows), MOST.cell),
  Steps: ({ items }) =>
    10 +
    3 * count(items, MOST.steps) +
    sizedText(toList(items, MOST.steps), MOST.cell),
  // A canvas takes about a megabyte of memory, or several on a sharp screen.
  Chart: ({ data, y }) => {
    const marks = count(data, MOST.points) * (count(y, MOST.series) || 1);
    return 100 + Math.min(marks, MOST.marks) / 10;
  },
} satisfies Record<string, SizeOf>;
