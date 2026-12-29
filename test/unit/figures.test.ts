import { expect, test } from 'vitest';
import {
  areAmounts,
  areFigures,
  decimalsOf,
  groupDigits,
  joinUnit,
} from '../../src/antd/figures.js';

test.each([
  ['1200', '1,200'],
  ['-1234567.8901', '-1,234,567.8901'],
  ['999', '999'],
  ['0.0001', '0.0001'],
  ['', ''],
  ['1e+21', '1e+21'],
])('writes %s as %s', (number, expected) => {
  expect(groupDigits(number)).toBe(expected);
});

test.each([
  ['1,200', '$', '$1,200'],
  ['-5', 'US$', '-US$5'],
  ['3', '\u20ac', '\u20ac3'],
  ['45', '%', '45%'],
  ['12', 'kWh', '12 kWh'],
  ['12', '$/month', '12$/month'],
  ['\u2014', '$', '\u2014$'],
  ['7', '', '7'],
])('joins %s and %s', (figure, unit, expected) => {
  const gap = (text: string) => (/^[a-z]/i.test(text) ? ' ' : '');
  expect(joinUnit(figure, unit, gap)).toBe(expected);
});

test('counts decimals', () => {
  expect([5, 3.25, '3.50', '1.'].map(decimalsOf)).toEqual([0, 2, 2, 0]);
});

test.each([
  ['numbers', [1, 2.5, null, '-'], true],
  ['numbers with units', ['1,200', '$12.50', '-0.8%', '12 months'], true],
  ['Chinese units', ['300 \u4e07\u5143', '12 \u4e2a\u6708'], true],
  ['words', ['high', 'low'], false],
  ['dates', ['2025-01-02', '2025-01-03'], false],
  ['ranges', ['3000 ~ 12000', '0'], false],
  ['nothing', ['', null, undefined], false],
])('finds figures in a column of %s', (_, values, expected) => {
  expect(areFigures(values)).toBe(expected);
});

test.each([
  ['amounts', [1200, 3400], ['revenue', 'Revenue'], true],
  ['a field without a value', [], ['price'], true],
  ['years', [2023, 2024], ['period', 'Period'], false],
  ['ids', [10_001, 10_002], ['orderId', 'Order'], false],
  ['codes', [10_001, 10_002], ['c', 'Product code'], false],
  ['phone numbers', [13_000_000_000], ['c', '\u624b\u673a\u53f7'], false],
  ['Chinese ids', [10_001], ['c', '\u8ba2\u5355\u7f16\u53f7'], false],
  ['words that contain one', [10_001], ['paid', 'Paid orders'], true],
  ['a title that is an element', [10_001], ['c', { type: 'b' }], true],
])('knows whether %s may have commas', (_, numbers, names, expected) => {
  expect(areAmounts(numbers, names)).toBe(expected);
});
