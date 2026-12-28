import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { en } from '../../src/antd/locale/en.js';
import { zh } from '../../src/antd/locale/zh/text.js';
import { createReader, toTone } from '../../src/antd/read.js';

const { toCell, toFigure, toNode, toText } = createReader(en);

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
  [0.0125, '0.013'],
  [0.123, '0.12'],
  [-0.001234, '-0.0012'],
  [-0.5, '-0.50'],
  [1 / 0, '\u2014'],
  [Number.NaN, '\u2014'],
  ['2026', '2026'],
  ['2026.12', '2026.12'],
  ['2026.80', '2,026.80'],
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

test('words of our own are in the language of the reader', () => {
  expect(toNode([true, false])).toBe('Yes, No');
  expect(createReader(zh).toNode([true, false])).toBe(`${zh.yes}, ${zh.no}`);
  expect(['kg', '%', '\u00b0C'].map(en.gap)).toEqual([' ', '', '']);
});

test('a list is read with its elements, and without what React leaves out', () => {
  const b = (text: string) => createElement('b', { key: 'same' }, text);
  const list = [b('1'), null, false, 2, [b('3'), [b('4')]], { a: 5 }];
  expect(renderToStaticMarkup(toNode(list))).toBe(
    '<b>1</b>2<b>3</b><b>4</b>{&quot;a&quot;:5}',
  );
  expect(toNode([1, 'x', null])).toBe('1, x, \u2014');
});

test('the texts of a list share the room of one', () => {
  const b = createElement('b', { key: 'b' }, 'x');
  const words = ['a'.repeat(300), b, 'c'.repeat(300), 'd'.repeat(300)];
  expect(renderToStaticMarkup(toCell(words))).toBe(
    `${'a'.repeat(300)}<b>x</b>${'c'.repeat(200)}\u2026`,
  );
  expect(toCell(['a'.repeat(300), 'b'.repeat(300)])).toHaveLength(501);
});

test('texts that are joined are cut again', () => {
  const words = Array(30).fill('a'.repeat(1000));
  expect(toText({ words })).toHaveLength(1001);
  expect(toText(words)).toHaveLength(20_001);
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
