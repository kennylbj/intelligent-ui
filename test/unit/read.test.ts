import { expect, test } from 'vitest';
import { toFigure, toNode, toTone } from '../../src/antd/read.js';

test.each([
  [19.9 * 3, '59.70'],
  [45.678, '45.68'],
  [1.005, '1.01'],
  [1234567, '1,234,567'],
  [1234567.891, '1,234,567.89'],
  [12345678901234, '12,345,678,901,234'],
  [100.00000000000001, '100'],
  [0.1 + 0.2 - 0.3, '0'],
  [-0, '0'],
  [0.0035, '0.0035'],
  [-0.001234, '-0.0012'],
  [-0.5, '-0.50'],
  [1 / 0, '\u2014'],
  [Number.NaN, '\u2014'],
  ['2026', '2026'],
  ['1616560.88', '1,616,560.88'],
  ['-123.4', '-123.4'],
  ['3.14.15', '3.14.15'],
  ['high', 'high'],
  ['', '\u2014'],
  [undefined, '\u2014'],
])('shows the figure %j as %s', (value, shown) => {
  expect(toFigure(value)).toBe(shown);
});

test('a value that is not a number is not shown as one', () => {
  expect(toNode(0 / 0)).toBe('\u2014');
  expect(toNode(12.34567)).toBe(12.3457);
});

test.each([
  ['danger', 'error'],
  ['error', 'error'],
  ['success', 'success'],
  ['purple', undefined],
  [{}, undefined],
])('reads the tone %s as %s', (word, tone) => {
  expect(toTone(word)).toBe(tone);
});
