import { expect, test } from 'vitest';
import {
  type ChartData,
  type ChartTheme,
  chartOption,
  legendOf,
  readChart,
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
const legend = (chart: ChartData, width: number) =>
  legendOf(chart, LOOK, width, measure);

test('a pie keeps the order of its data, and so its colours', () => {
  const before = legend(read('pie', [10, 30, 60]), 100);
  const after = legend(read('pie', [60, 30, 10]), 100);
  expect(before?.map(({ name }) => name)).toEqual([
    'n0 10%',
    'n1 30%',
    'n2 60%',
  ]);
  expect(after?.map(({ name }) => name)).toEqual([
    'n0 60%',
    'n1 30%',
    'n2 10%',
  ]);
  expect(after?.map(({ color }) => color)).toEqual(
    before?.map(({ color }) => color),
  );
  expect(new Set(before?.map(({ color }) => color)).size).toBe(3);

  // The slices are drawn in the order of the legend, with its colours.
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
  expect(option.color.slice(0, 3)).toEqual(after?.map(({ color }) => color));
});

test('a pie adds up its smallest slices', () => {
  const all = legend(read('pie', [1, 9, 8, 7, 6, 5, 4, 3, 7]), 100);
  expect(all?.map(({ name }) => name.split(' ')[0])).toEqual([
    'n1',
    'n2',
    'n3',
    'n4',
    'n5',
    'n6',
    'n8',
    'Other',
  ]);
  expect(all?.at(-1)?.name).toMatch(/ 8%$/);
});

test('the names of a pie are around it only where they fit', () => {
  const chart = read('pie', [50, 50]);
  expect(legend(chart, 760)).toBeNull();
  expect(legend(chart, 340)).toHaveLength(2);
  // On a hidden tab.
  expect(legend(chart, 0)).toBeNull();
});

test('several series are named below the chart', () => {
  expect(legend(read('bar', [1, 2]), 760)).toBeNull();
  expect(
    legend(read('bar', [1, 2], ['v', 'w']), 760)?.map(({ name }) => name),
  ).toEqual(['v', 'w']);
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
