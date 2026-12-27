import { describe, expect, test } from 'vitest';
import { createFormatters } from '../../src/sandbox/intl.js';
import { Program } from './helpers.js';

/** Runs expressions in the sandbox and here, where they must agree. */
const agree = (expressions: string[]) => {
  const list = `[${expressions.join(',\n')}]`;
  const program = new Program(
    `const list = () => ${list}.map((x) => typeof x === 'string' ? x : JSON.stringify(x));
     export default () => <Table rows={list()} />;`,
  );
  expect(program.result.error).toBeUndefined();
  const wanted: unknown[] = new Function(`return ${list}`)();
  expect(program.find('Table')?.p?.rows).toEqual(
    wanted.map((value) =>
      typeof value === 'string' ? value : JSON.stringify(value),
    ),
  );
};

const NUMBERS = [
  '0',
  '-0',
  '1234.5678',
  '-84967.25726032555',
  '0.07',
  '1e21',
  '418000000',
  'NaN',
  '-Infinity',
];
const DATE = 'new Date(2026, 0, 5, 9, 3, 7)';

describe('the sandbox formats like the browser', () => {
  test.each([
    [''],
    ["'zh-CN'"],
    ["'zh-CN', { style: 'percent', maximumFractionDigits: 2 }"],
    ["'zh-CN', { style: 'currency', currency: 'CNY' }"],
    ["'zh-CN', { style: 'currency', currency: 'JPY' }"],
    ["'zh-CN', { notation: 'compact' }"],
    ["'en-US', { maximumSignificantDigits: 3 }"],
    ["'de-DE', { style: 'unit', unit: 'kilometer', signDisplay: 'always' }"],
    ['undefined, { minimumFractionDigits: 2, useGrouping: false }'],
  ])('numbers: %s', (args) => {
    agree(NUMBERS.map((value) => `(${value}).toLocaleString(${args})`));
    agree(
      NUMBERS.map((value) => `new Intl.NumberFormat(${args}).format(${value})`),
    );
  });

  test.each([
    [''],
    ["'zh-CN'"],
    ["'zh-CN', { hour: '2-digit', minute: '2-digit' }"],
    ["'zh-CN', { hour: 'numeric', hour12: true }"],
    ["'zh-CN', { month: 'long' }"],
    ["'zh-CN', { year: 'numeric', month: '2-digit' }"],
    ["'zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }"],
    ["'zh-CN', { dateStyle: 'full', timeStyle: 'short' }"],
    ["'en-GB', { year: 'numeric', month: 'short', day: '2-digit' }"],
    ["'zh-CN', { timeZone: 'America/New_York', timeZoneName: 'short' }"],
  ])('dates: %s', (args) => {
    agree([
      `${DATE}.toLocaleString(${args})`,
      `new Intl.DateTimeFormat(${args}).format(${DATE})`,
      `Intl.DateTimeFormat(${args}).format(+${DATE})`,
      `new Intl.DateTimeFormat(${args}).formatToParts(${DATE})`,
    ]);
    // These two refuse a style for the other half.
    if (args.includes('timeStyle')) return;
    agree([
      `${DATE}.toLocaleDateString(${args})`,
      `${DATE}.toLocaleTimeString(${args})`,
      `new Date(NaN).toLocaleDateString(${args})`,
    ]);
  });

  test('order, lists, plurals and relative times', () => {
    agree([
      "['\u5f20', '\u674e', '\u738b', '\u8d75', 'b', 'A'].sort((a, b) => a.localeCompare(b, 'zh-CN'))",
      "['10', '9', '1'].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))",
      "['b', 'a', 'C'].sort(new Intl.Collator('en').compare)",
      "'a'.localeCompare('a')",
      "new Intl.ListFormat('zh-CN').format(['a', 'b', 'c'])",
      "new Intl.PluralRules('en', { type: 'ordinal' }).select(2)",
      "new Intl.RelativeTimeFormat('zh-CN', { numeric: 'auto' }).format(-1, 'day')",
    ]);
  });

  test('wrong options throw at the same place', () => {
    const program = new Program(
      `const tryIt = (run) => { try { run(); return 'fine'; } catch (error) { return error.name; } };
       export default () => <Text content={[
         tryIt(() => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 999 })),
         tryIt(() => (1).toLocaleString('not a locale')),
         tryIt(() => new Intl.NumberFormat('zh-CN', { style: 'currency' })),
       ].join()} />;`,
    );
    expect(program.text).toBe('RangeError,RangeError,TypeError');
  });

  test('is fast enough for a large table', () => {
    const program = new Program(
      `const rows = Array.from({ length: 500 }, (_, i) => [(i * 1.5).toLocaleString(), (i / 7).toLocaleString('zh-CN', { maximumFractionDigits: 2 }), 'n' + (i * 7) % 500]);
       rows.sort((a, b) => a[2].localeCompare(b[2]));
       export default () => <Table rows={rows} />;`,
    );
    expect(program.result.error).toBeUndefined();
  });
});

describe('the bridge', () => {
  test('makes known formatters only', () => {
    const make = createFormatters();
    expect(make('NumberFormat.format', '["en"]').use(1234)).toBe('1,234');
    for (const name of [
      'Segmenter.segment',
      'NumberFormat.constructor',
      'NumberFormat.compare',
      'constructor',
      '__proto__',
      '',
    ]) {
      expect(() => make(name, '["en"]')).toThrow(TypeError);
    }
  });

  // The browser visits every place of a list, and nothing can stop it.
  test('never passes on anything that takes long', () => {
    const make = createFormatters();
    const start = performance.now();
    for (const locales of [
      { length: 1e15 },
      [{ length: 1e15 }],
      ['x'.repeat(101)],
      Array(21).fill('en'),
      [1],
    ]) {
      const setup = JSON.stringify([locales]);
      expect(() => make('NumberFormat.format', setup)).toThrow(TypeError);
    }
    const long = JSON.stringify([null, { a: 'x'.repeat(3000) }]);
    expect(() => make('NumberFormat.format', long)).toThrow(RangeError);
    const options = JSON.stringify([null, { style: { length: 1e15 } }]);
    expect(make('NumberFormat.format', options).use(1)).toBe('1');

    const list = make('ListFormat.format', '["en"]');
    expect(() => list.use('{"length":1e15}')).toThrow(TypeError);
    expect(() => list.use(`["${'x'.repeat(30_000)}"]`)).toThrow(RangeError);
    const [a, b] = ['\u0301\u0323', '\u0323\u0301'].map(
      (marks) => `Z${marks.repeat(100_000)}`,
    ) as [string, string];
    make('Collator.compare', '["en"]').use(a, b);
    expect(performance.now() - start).toBeLessThan(200);
  });

  test('never runs out of formats', () => {
    const program = new Program(
      `const texts = Array.from({ length: 500 }, (_, i) =>
         (1234.5678).toLocaleString('en', { maximumFractionDigits: i % 4, minimumIntegerDigits: 1 + (i % 21), useGrouping: i < 250 }));
       const kept = new Intl.NumberFormat('en');
       for (let i = 1; i <= 21; i++) for (let k = 0; k < 9; k++) (1).toLocaleString('en', { minimumIntegerDigits: i, maximumFractionDigits: k });
       export default () => <Text content={kept.format(1234) + ' ' + texts[0] + ' ' + (1234567n).toLocaleString()} />;`,
    );
    expect(program.result.error).toBeUndefined();
    expect(program.text).toBe('1,234 1,235 1,234,567');
  });
});
