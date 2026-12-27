import { expect, test } from 'vitest';
import { formatDate, formatNumber } from '../../src/sandbox/guest/format.js';

// The real `Intl` of Node is the reference.
const numbers = [
  0,
  -0,
  1,
  -1,
  0.5,
  1.005,
  2.675,
  1234.5,
  84967.25726032555,
  -1234567.891,
  1e8,
  123456789012,
  1e21,
  0.000001234,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
];

test.each([
  [undefined],
  [{ maximumFractionDigits: 0 }],
  [{ maximumFractionDigits: 2 }],
  [{ minimumFractionDigits: 2 }],
  [{ minimumFractionDigits: 2, maximumFractionDigits: 2 }],
  [{ minimumFractionDigits: 5 }],
  [{ useGrouping: false }],
  [{ minimumIntegerDigits: 2 }],
  [{ style: 'percent' }],
  [{ style: 'percent', maximumFractionDigits: 1 }],
  [{ style: 'currency', currency: 'CNY' }],
  [{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }],
  [{ style: 'currency', currency: 'EUR' }],
  [{ signDisplay: 'always' }],
  [{ signDisplay: 'exceptZero' }],
] as Intl.NumberFormatOptions[][])(
  'numbers with %j look as in a browser',
  (options) => {
    for (const value of numbers) {
      expect([value, formatNumber(value, options as object)]).toEqual([
        value,
        value.toLocaleString('zh-CN', options),
      ]);
    }
  },
);

test('large numbers can be shortened', () => {
  const compact = { notation: 'compact', maximumFractionDigits: 1 } as const;
  for (const value of [999, 12345, 5230000, 418000000]) {
    expect(formatNumber(value, compact)).toBe(
      value.toLocaleString('zh-CN', compact),
    );
  }
});

const dates = [
  new Date(2026, 0, 5, 9, 3, 7),
  new Date(2025, 11, 31, 23, 59, 59),
];

test.each([
  [undefined],
  [{ year: 'numeric', month: '2-digit', day: '2-digit' }],
  [{ year: 'numeric', month: 'long', day: 'numeric' }],
  [{ year: 'numeric', month: 'long' }],
  [{ month: 'short', day: 'numeric' }],
  [{ month: 'numeric', day: 'numeric' }],
  [{ year: 'numeric' }],
  [{ weekday: 'long' }],
  [{ year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }],
  [{ dateStyle: 'long' }],
  [{ dateStyle: 'short' }],
] as Intl.DateTimeFormatOptions[][])(
  'dates with %j look as in a browser',
  (options) => {
    for (const date of dates) {
      expect(formatDate(date, options as object, 'date')).toBe(
        date.toLocaleDateString('zh-CN', options),
      );
    }
  },
);

test.each([
  [undefined],
  [{ hour: '2-digit', minute: '2-digit' }],
  [{ hour: '2-digit', minute: '2-digit', second: '2-digit' }],
  [{ timeStyle: 'short' }],
] as Intl.DateTimeFormatOptions[][])(
  'times with %j look as in a browser',
  (options) => {
    for (const date of dates) {
      expect(formatDate(date, options as object, 'time')).toBe(
        date.toLocaleTimeString('zh-CN', options),
      );
    }
  },
);

test('a date and time together, and a date that is none', () => {
  for (const date of dates) {
    expect(formatDate(date, {}, 'both')).toBe(date.toLocaleString('zh-CN'));
  }
  expect(formatDate(new Date(Number.NaN))).toBe('Invalid Date');
});
