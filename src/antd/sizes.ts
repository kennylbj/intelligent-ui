import type { SizeOf } from '../kit/defineKit.js';
import { toList } from './read.js';

/** How much the components draw at most, whatever a program asks for. */
export const MOST = {
  /** Rows on one page of a table. */
  rows: 15,
  columns: 50,
  steps: 100,
  tabs: 50,
  /** Rows of data in a chart, its series, and both multiplied. */
  points: 1000,
  series: 20,
  marks: 5000,
} as const;

const count = (value: unknown, most: number) => toList(value, most).length;

/** Components that draw much from little data. */
export const sizes = {
  Table: ({ columns, rows }) =>
    10 + count(columns, MOST.columns) * (1 + count(rows, MOST.rows)),
  Steps: ({ items }) => 10 + 2 * count(items, MOST.steps),
  // A canvas takes about a megabyte of memory, or several on a sharp screen.
  Chart: ({ data, y }) => {
    const marks = count(data, MOST.points) * (count(y, MOST.series) || 1);
    return 100 + Math.min(marks, MOST.marks) / 10;
  },
} satisfies Record<string, SizeOf>;
