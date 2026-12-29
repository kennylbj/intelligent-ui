import { expect, test } from 'vitest';
import {
  type ChartData,
  type ChartTheme,
  chartOption,
  heightOf,
  isLying,
  readChart,
  slicesOf,
  unitAbove,
  wrap,
} from '../../src/antd/chartOption.js';

/** Ten pixels for every character. */
const lines = (name: string, room: number) =>
  wrap(name, room, (text) => 10 * text.length).split('\n');

test.each([
  ['a name that fits', 'one two', 70, ['one two']],
  ['words', 'North-East region 12', 100, ['North-East', 'region 12']],
  [
    'words with a hyphen',
    'North-East region',
    60,
    ['North-', 'East', 'region'],
  ],
  ['a word that is too long', 'abcdefgh ij', 50, ['abcde', 'fgh', 'ij']],
  [
    'text without spaces',
    '\u4e00\u4e8c\u4e09\u56db\u4e94',
    20,
    ['\u4e00\u4e8c', '\u4e09\u56db', '\u4e94'],
  ],
  ['too much text', 'abcdefghij', 20, ['ab', 'cd', 'ef', 'gh\u2026']],
  ['nothing', '', 20, ['']],
])('breaks %s into lines', (_, name, room, expected) => {
  expect(lines(name, room)).toEqual(expected);
});

const LOOK: ChartTheme = {
  dark: false,
  surface: '#ffffff',
  ink: '#000000',
  quiet: '#888888',
  line: '#eeeeee',
  font: 'Arial',
  others: 'Other',
  gap: () => ' ',
};
const measure = (text: string) => 10 * text.length;

const read = (type: string, values: unknown[], y: unknown = ['v']) => {
  const data = values.map((v, i) => ({ name: `n${i}`, v, w: 1 }));
  return readChart({ type, data, x: 'name', y }) as ChartData;
};
const slices = (values: number[]) => slicesOf(read('pie', values), 'Other');

test('a pie keeps the order of its data, and so its colours', () => {
  const shares = (values: number[]) =>
    slices(values).map(({ name, share }) => `${name} ${share}`);
  expect(shares([10, 30, 60])).toEqual(['n0 10%', 'n1 30%', 'n2 60%']);
  expect(shares([60, 30, 10])).toEqual(['n0 60%', 'n1 30%', 'n2 10%']);
  expect(shares([1, 2])).toEqual(['n0 33.33%', 'n1 66.67%']);

  // The slices are drawn in the order of the list beside them.
  const pie = read('pie', [60, 30, 10]);
  const option = chartOption(pie, LOOK, 100, measure) as {
    color: string[];
    series: [{ data: { name: string }[] }];
  };
  expect(option.series[0].data.map(({ name }) => name)).toEqual([
    'n0',
    'n1',
    'n2',
  ]);
  expect(new Set(option.color.slice(0, 8)).size).toBe(8);
});

test('a pie adds up its smallest slices', () => {
  const all = slices([1, 9, 8, 7, 6, 5, 4, 3, 7]);
  expect(all.map(({ name }) => name)).toEqual([
    'n1',
    'n2',
    'n3',
    'n4',
    'n5',
    'n6',
    'n8',
    'Other',
  ]);
  expect(all.at(-1)).toMatchObject({ value: 4, share: '8%' });
});

const compare = (names: string[], value = 1, unit = '') =>
  readChart({
    type: 'bar',
    data: names.map((name) => ({ name, value })),
    x: 'name',
    y: 'value',
    unit,
  }) as ChartData;

const CITIES = ['Berlin', 'Marseille', 'Sundsvall'];

test.each([
  ['things without an order', CITIES, 1, true],
  ['a single thing', ['Berlin'], 1, true],
  ['months', ['Jan', 'February', 'Mar', 'Apr'], 1, false],
  ['Chinese months', ['\u4e00\u6708', '\u4e8c\u6708'], 1, false],
  ['years', ['2023', '2024', '2025'], 1, false],
  ['numbered things', ['Week 1', 'Week 2', 'Later'], 1, false],
  ['values below zero', CITIES, -1, false],
  ['many things', 'abcdefghi'.split(''), 1, false],
])('bars of %s', (_, names, value, expected) => {
  expect(isLying(compare(names, value))).toBe(expected);
});

test('several series stand beside each other', () => {
  expect(isLying(read('bar', [1, 2], ['v', 'w']))).toBe(false);
});

test('a chart is never lower with less room', () => {
  const chart = compare(['A name of many words', 'x']);
  const heights = [1000, 300, 100].map((width) =>
    heightOf(chart, width, measure),
  );
  expect(heights).toEqual([...heights].sort((a, b) => a - b));
  expect(heights[2]).toBeGreaterThan(heights[0] as number);
  // On a hidden tab, or not measured yet.
  expect(heightOf(chart, 0, measure)).toBe(heights[0]);
});

test('a short unit stands behind the values, and any other above them', () => {
  expect(unitAbove(compare(CITIES, 1, 'kWh'))).toBe('');
  expect(unitAbove(compare(CITIES, 1, 'thousand USD'))).toBe('thousand USD');
  expect(unitAbove(compare(['Jan', 'Feb'], 1, 'kWh'))).toBe('kWh');
});

test.each([
  ['as many as there is room for', 2, false],
  ['too close to each other', 2_000_000, true],
])('an axis is there for values that are %s', (_, value, expected) => {
  const option = chartOption(
    compare(['Jan', 'Feb', 'Mar'], value),
    LOOK,
    200,
    measure,
  ) as { yAxis: { axisLabel: { show: boolean } } };
  expect(option.yAxis.axisLabel.show).toBe(expected);
});

test.each([
  ['a pie of zeros', 'pie', [0, 0, -1]],
  ['no numbers', 'bar', ['a', null, undefined]],
  ['no data', 'line', []],
])('%s has nothing to plot', (_, type, values) => {
  expect(read(type, values)).toBeNull();
});

test('reads numbers that are written as text, and a single field', () => {
  expect(read('area', ['12.5', '', 0], 'v')).toEqual({
    type: 'bar',
    names: ['n0', 'n1', 'n2'],
    series: [{ name: 'v', values: [12.5, null, 0] }],
    unit: '',
  });
});
