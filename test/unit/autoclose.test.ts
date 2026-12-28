import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { autoclose } from '../../src/core/autoclose.js';
import { LIMITS } from '../../src/core/limits.js';
import { compile } from '../../src/sandbox/compile.js';

const replies = readdirSync('fixtures/replies').map(
  (name) => [name, readFileSync(`fixtures/replies/${name}`, 'utf8')] as const,
);

const parses = (source: string): boolean => {
  try {
    new Function(`return ${compile(source, [])}`);
    return true;
  } catch {
    return false;
  }
};

const inApp = (jsx: string) =>
  `export default function App() { return (<Stack>${jsx}`;

describe('cutting recorded replies', () => {
  test('there are replies to cut', () => {
    expect(replies.length).toBeGreaterThan(150);
  });

  test('a finished reply is returned as it is', () => {
    for (const [name, source] of replies) {
      expect([name, autoclose(source)]).toEqual([name, source]);
    }
  });

  // One reply to each request at every position, the others here and there.
  test('every cut gives nothing or a program that parses', () => {
    const broken: string[] = [];
    let checked = 0;
    for (const [name, source] of replies) {
      const seen = new Set<string>();
      const step = name.endsWith('-1.jsx') ? 1 : 23;
      for (let end = 1; end <= source.length; end += step) {
        const closed = autoclose(source.slice(0, end));
        if (closed === null || seen.has(closed)) continue;
        seen.add(closed);
        checked++;
        if (!parses(closed)) broken.push(`${name} at ${end}`);
      }
    }
    expect(checked).toBeGreaterThan(1000);
    expect(broken).toEqual([]);
  }, 60_000);

  test('a longer text never draws less', () => {
    const shrunk: string[] = [];
    for (const [name, source] of replies) {
      let last = 0;
      for (let end = 1; end <= source.length; end += 11) {
        const elements = autoclose(source.slice(0, end))?.match(/<[A-Z]/g);
        const count = elements?.length ?? 0;
        if (count < last) shrunk.push(`${name} at ${end}`);
        last = count;
      }
    }
    expect(shrunk).toEqual([]);
  }, 60_000);
});

describe('unfinished code', () => {
  test.each([
    [
      'nothing to draw yet',
      'export default function App() { const a = [',
      null,
    ],
    [
      'an element outside any other',
      'const icon = <Tag text="x" />; const b = [',
      null,
    ],
    [
      'an open tag',
      inApp('<Text content="a" /><Text cont'),
      inApp('<Text content="a" /></Stack>)}'),
    ],
    ['an open string prop', inApp('<Text content="a'), inApp('</Stack>)}')],
    ['open text', inApp('<b>one</b> and tw'), inApp('<b>one</b></Stack>)}')],
    [
      'nested elements',
      inApp('<Section><Text /><Te'),
      inApp('<Section><Text /></Section></Stack>)}'),
    ],
    [
      'an open list',
      inApp('{rows.map((r) => <Text key={r} />'),
      inApp('{rows.map((r) => <Text key={r} />)}</Stack>)}'),
    ],
    [
      'a choice without its second half',
      inApp('{on ? <Text /> : <Bu'),
      inApp('{on ? <Text /> : null}</Stack>)}'),
    ],
    [
      'a finished choice',
      inApp('{on ? <Text /> : <Button />}<T'),
      inApp('{on ? <Text /> : <Button />}</Stack>)}'),
    ],
    [
      'optional chaining is no choice',
      inApp('{a?.b ?? <Text /><'),
      inApp('{a?.b ?? <Text />}</Stack>)}'),
    ],
    [
      'a fragment',
      'const App = () => <><Text /><Te',
      'const App = () => <><Text /></>',
    ],
    [
      'an element as a prop',
      inApp('<Section title={<b>x</b>} chi'),
      inApp('</Stack>)}'),
    ],
    [
      'a comment with a quote',
      inApp("{/* it's */}<Text /><B"),
      inApp("{/* it's */}<Text /></Stack>)}"),
    ],
    [
      'a regular expression',
      `const r = /[<"/]/g; ${inApp('<Text /><B')}`,
      `const r = /[<"/]/g; ${inApp('<Text /></Stack>)}')}`,
    ],
    [
      'a comparison',
      `const big = a < b && b > c; ${inApp('<Text /><B')}`,
      `const big = a < b && b > c; ${inApp('<Text /></Stack>)}')}`,
    ],
    [
      'a division',
      `const x = (a + b) / 2, y = a / 3; ${inApp('<Text /><B')}`,
      `const x = (a + b) / 2, y = a / 3; ${inApp('<Text /></Stack>)}')}`,
    ],
    [
      'a type argument',
      `const [a] = useState<string>("<"); ${inApp('<Text /><B')}`,
      `const [a] = useState<string>("<"); ${inApp('<Text /></Stack>)}')}`,
    ],
    [
      'a template string',
      inApp('<Text content={`${a ? `<b>` : "}"} </Stack>`} /><B'),
      inApp('<Text content={`${a ? `<b>` : "}"} </Stack>`} /></Stack>)}'),
    ],
  ])('%s', (_, source, expected) => {
    expect(autoclose(source)).toBe(expected);
  });

  test.each([
    'export',
    'export def',
    'export default',
    'export default function',
    'export default function App()',
    'export default function App({ a = {} }) ',
    'async function load()',
    'class Point',
  ])('a component, and then only %s', (next) => {
    const icon = 'function Icon() { return <Tag text="x" />; }\n\n';
    expect(autoclose(icon + next)).toBe(icon);
  });

  test.each([
    'export default App',
    'export default memo(App)',
    'functions(1)',
    'const App = () => <Icon />',
  ])('a component, and then %s', (next) => {
    const whole = `function Icon() { return <Tag text="x" />; }\n\n${next}`;
    expect(autoclose(whole)).toBe(whole);
  });

  test('a function with a type parameter', () => {
    const helper = 'const first = <T extends object>(list: T[]) => list[0];';
    expect(autoclose(`${helper} ${inApp('<Text /><B')}`)).toBe(
      `${helper} ${inApp('<Text /></Stack>)}')}`,
    );
  });

  test('odd code never throws', () => {
    for (const source of [
      '',
      '}',
      ')))',
      '</a>',
      '<',
      '`${',
      '"\\',
      '/',
      '{?:',
      '<a b=',
      '\\',
      '<A></A></A>}',
    ]) {
      expect(() => autoclose(source)).not.toThrow();
    }
  });

  // It runs on the page's thread, over whatever a model writes.
  test.each([
    ['open elements', '<A>'],
    ['finished elements', '<A/>'],
    ['open brackets', '('],
    ['open expressions', '<A>{'],
    ['words', 'return '],
    ['one long word', 'x'],
    ['choices', 'a?'],
    ['templates', '`${'],
    ['type parameters', '<T extends '],
    ['unfinished strings', "'\\"],
    ['slashes', '=/['],
  ])('takes no time for many %s', (_, part) => {
    const source = `const App = () => <S><A/>${part.repeat(
      (LIMITS.source - 100) / part.length,
    )}`;
    const start = performance.now();
    autoclose(source);
    expect(performance.now() - start).toBeLessThan(100);
  });

  test('code that is too long is not looked at', () => {
    expect(autoclose(`${inApp('<Text />')}${' '.repeat(40_000)}`)).toBeNull();
  });
});
