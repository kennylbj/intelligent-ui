import { describe, expect, test } from 'vitest';
import type { Element } from '../../src/core/protocol.js';
import { Program } from './helpers.js';

const app = (body: string, output = '{String(out)}') =>
  `export default function App() { let out = ''; ${body}; return <Stack>${output}</Stack>; }`;

describe('drawing', () => {
  test('elements, props and texts become plain data', () => {
    const program = new Program(
      app('', '<Text content="a" muted />{1}{null}{false}b'),
    );
    expect(program.tree).toEqual({
      t: '',
      k: '0',
      c: [
        {
          t: 'Stack',
          k: '0',
          p: {},
          c: [
            { t: 'Text', k: '0', p: { content: 'a', muted: true }, c: [] },
            '1',
            'b',
          ],
        },
      ],
    });
  });

  test('siblings keep their keys when a neighbour comes or goes', () => {
    const program = new Program(
      `export default function App() {
        const [on, setOn] = useState(false);
        return <Stack><Button onClick={() => setOn(true)} />{on && <Text content="x" />}<Slider /></Stack>;
      }`,
    );
    const before = program.find('Slider')?.k;
    expect(program.use('Button', 'onClick').find('Text')).toBeDefined();
    expect(program.find('Slider')?.k).toBe(before);
  });

  test('two lists with the same keys do not clash', () => {
    const program = new Program(
      app(
        '',
        `{['a'].map((k) => <Text key={k} />)}{['a', 'a'].map((k) => <Tag key={k} />)}`,
      ),
    );
    const children = program.find('Stack')?.c as Element[];
    expect(new Set(children.map((child) => child.k)).size).toBe(3);
  });

  test('elements can be props, inside lists too', () => {
    const program = new Program(
      app('', '<Table rows={[{ state: <Tag text="ok" />, run: () => 1 }]} />'),
    );
    expect(program.find('Table')?.p?.rows).toEqual([
      {
        state: { $el: { t: 'Tag', k: '0', p: { text: 'ok' }, c: [] } },
        run: { $fn: expect.any(String) },
      },
    ]);
  });

  test('values without a JSON form are turned into something readable', () => {
    const program = new Program(
      app(
        '',
        '<Table a={NaN} b={new Set([1])} c={10n} d={undefined} e={[undefined]} />',
      ),
    );
    expect(program.find('Table')?.p).toEqual({
      a: null,
      b: [1],
      c: '10',
      e: [null],
    });
  });

  test('imports, a missing export and own names all work', () => {
    const program = new Program(
      `import React, { useState } from 'react';
       import { Stack, Text } from 'some-library';
       const Tag = ({ children }) => <Text content={children} />;
       const App = () => { const [n] = React.useState(2); return <Stack><Tag>{'n' + n}</Tag></Stack>; };`,
    );
    expect(program.text).toBe('n2');
  });
});

describe('hooks', () => {
  test('state changes redraw with the latest value', () => {
    const program = new Program(
      `export default function App() {
        const [n, setN] = useState(1);
        return <Stack>{n}<Button onClick={() => { setN(n + 1); setN((x) => x * 10); }} /></Stack>;
      }`,
    );
    expect(program.use('Button', 'onClick').text).toBe('20');
    expect(program.use('Button', 'onClick').text).toBe('210');
  });

  test('a removed component starts again when it comes back', () => {
    const program = new Program(
      `const Counter = () => { const [n, setN] = useState(0); return <Slider value={n} onChange={setN} />; };
       export default function App() {
        const [on, setOn] = useState(true);
        return <Stack><Button onClick={() => setOn(!on)} />{on && <Counter />}</Stack>;
      }`,
    );
    program.use('Slider', 'onChange', 7);
    expect(program.find('Slider')?.p?.value).toBe(7);
    program.use('Button', 'onClick').use('Button', 'onClick');
    expect(program.find('Slider')?.p?.value).toBe(0);
  });

  test('state follows the key when a list is sorted', () => {
    const program = new Program(
      `const Item = ({ id }) => { const [n, setN] = useState(id); return <Slider value={n} onChange={setN} />; };
       export default function App() {
        const [ids, setIds] = useState(['a', 'b']);
        return <Stack><Button onClick={() => setIds(['b', 'a'])} />{ids.map((id) => <Item key={id} id={id} />)}</Stack>;
      }`,
    );
    program.use('Slider', 'onChange', 'changed').use('Button', 'onClick');
    const values = JSON.stringify(program.tree).match(/"value":"\w+"/g);
    expect(values).toEqual(['"value":"b"', '"value":"changed"']);
  });

  test('memo keeps its value until a dependency changes', () => {
    const program = new Program(
      `let runs = 0;
       export default function App() {
        const [n, setN] = useState(0);
        const memo = useMemo(() => ++runs, [n > 1]);
        return <Stack>{memo}<Button onClick={() => setN(n + 1)} /></Stack>;
      }`,
    );
    expect(program.use('Button', 'onClick').text).toBe('1');
    expect(program.use('Button', 'onClick').text).toBe('2');
  });

  test('effects run after drawing, when a dependency changes', () => {
    const program = new Program(
      `export default function App() {
        const [n, setN] = useState(1);
        const [double, setDouble] = useState(0);
        useEffect(() => { setDouble(n * 2); }, [n]);
        return <Stack>{double}<Button onClick={() => setN(5)} /></Stack>;
      }`,
    );
    expect(program.text).toBe('2');
    expect(program.use('Button', 'onClick').text).toBe('10');
  });

  test('refs and reducers work', () => {
    const program = new Program(
      `export default function App() {
        const clicks = useRef(0);
        const [n, add] = useReducer((s, a) => s + a, 1);
        return <Stack>{n}/{clicks.current}<Button onClick={() => { clicks.current++; add(4); }} /></Stack>;
      }`,
    );
    expect(program.use('Button', 'onClick').text).toBe('5/1');
  });

  test('an async handler goes on after an await', () => {
    const program = new Program(
      `export default function App() {
        const [n, setN] = useState(0);
        return <Stack>{n}<Button onClick={async () => { await null; setN(3); }} /></Stack>;
      }`,
    );
    expect(program.use('Button', 'onClick').text).toBe('3');
  });
});

describe('ask', () => {
  test('passes on texts during a click, cut to 2,000 characters', () => {
    const program = new Program(
      app('', `<Button onClick={() => ask('x'.repeat(5000))} />`),
    );
    expect(program.use('Button', 'onClick').result.drawing?.asks).toEqual([
      'x'.repeat(2000),
    ]);
  });

  test('is silent while drawing, in effects and at the top level', () => {
    const program = new Program(
      `ask('top');
       export default function App() { ask('draw'); useEffect(() => { ask('effect'); }, []); return <Button onClick={() => {}} />; }`,
    );
    expect(program.result.drawing?.asks).toEqual([]);
    expect(program.use('Button', 'onClick').result.drawing?.asks).toEqual([]);
  });
});

describe('a new version of the source', () => {
  const version = (first: number, extra = '') =>
    `export default function App() {
      const [n, setN] = useState(${first});
      return <Stack><Slider value={n} onChange={setN} />${extra}</Stack>;
    }`;

  test('takes over new starting values', () => {
    const program = new Program(version(1)).load(version(2));
    expect(program.find('Slider')?.p?.value).toBe(2);
  });

  test('keeps what the user has set', () => {
    const program = new Program(version(1)).use('Slider', 'onChange', 9);
    program.load(version(2, '<Text content="more" />'));
    expect(program.find('Slider')?.p?.value).toBe(9);
    expect(program.text).toBe('more');
  });

  test('that fails leaves the running one alone', () => {
    const program = new Program(version(1)).use('Slider', 'onChange', 9);
    const onChange = program.handler('Slider', 'onChange');
    expect(
      program.load('export default () => missing').result.error?.code,
    ).toBe('render');
    expect(program.load('export default (').result.error?.code).toBe('compile');
    expect(program.call(onChange, 10).find('Slider')?.p?.value).toBe(10);
  });
});

describe('saved state', () => {
  const source = `export default function App() {
    const [data, setData] = useState({ n: 0 });
    const [order] = useState(() => Math.random());
    const shuffled = useMemo(() => Math.random(), []);
    const clicks = useRef(0);
    const next = {
      n: data.n + 1, set: new Set(['a']), map: new Map([[1, { $: 'x' }]]), date: new Date(5),
      odd: [NaN, -0, Infinity, undefined], nothing: undefined,
    };
    const all = () => [data.n, data.set?.has('a'), data.map?.get(1).$, data.date?.getTime(),
      Object.is(data.odd?.[1], -0), String(data.odd?.[0]), 'nothing' in data, order, shuffled, clicks.current];
    return <Stack>{all().join()}<Button onClick={() => { clicks.current++; setData(next); }} /></Stack>;
  }`;

  test('continues in another sandbox exactly where it was', () => {
    const first = new Program(source).use('Button', 'onClick');
    expect(first.text).toMatch(/^1,true,x,5,true,NaN,true,/);
    const second = new Program().load(source, first.state, true);
    expect(second.text).toBe(first.text);
    expect(second.tree).toEqual(first.tree);
    expect(second.use('Button', 'onClick').text).toMatch(/^2,/);
  });

  test('leaves out what is not data', () => {
    const program = new Program(
      `export default function App() {
        const [f] = useState(() => () => 1);
        const [n, setN] = useState(0);
        return <Stack>{f()}/{n}<Slider value={n} onChange={setN} /></Stack>;
      }`,
    ).use('Slider', 'onChange', 4);
    const state = program.state;
    expect(state).not.toBeNull();
    expect(new Program().load(app('', 'x'), state).text).toBe('x');
  });

  test('is not saved when it is too large', () => {
    const program = new Program(app(`useState('x'.repeat(300 * 1024))`));
    expect(program.state).toBeNull();
    const memo = new Program(
      app(`useState(1); useMemo(() => 'x'.repeat(300 * 1024), [])`),
    );
    expect(memo.state).not.toBeNull();
  });
});

describe('limits and attacks', () => {
  test('there is no way to the host', () => {
    const globals = [
      'window',
      'document',
      'fetch',
      'XMLHttpRequest',
      'WebSocket',
      'localStorage',
      'process',
      'postMessage',
      'importScripts',
      'self',
      'setTimeout',
    ];
    const program = new Program(
      app(`out = [${globals.map((name) => `typeof ${name}`).join()}].join()`),
    );
    expect(new Set(program.text.split(','))).toEqual(new Set(['undefined']));
    const reach = new Program(
      app(
        `out = Stack.constructor.constructor('return typeof window + typeof fetch + typeof self')()`,
      ),
    );
    expect(reach.text).toBe('undefinedundefinedundefined');
  });

  test.each([
    ['while drawing', app('while (true) {}')],
    ['at the top level', `while (true) {} ${app('')}`],
    ['inside try', app('while (true) { try { while (true) {} } catch {} }')],
  ])('an endless loop %s is stopped', (_, source) => {
    const start = Date.now();
    const program = new Program(source);
    expect(program.result.error?.code).toBe('timeout');
    expect(Date.now() - start).toBeLessThan(700);
  });

  test('an endless loop in a handler leaves the UI usable', () => {
    const program = new Program(
      `export default function App() {
        const [n, setN] = useState(0);
        return <Stack>{n}<Button onClick={() => { while (true) {} }} /><Slider onChange={setN} /></Stack>;
      }`,
    );
    program.use('Button', 'onClick');
    expect(program.result.error?.code).toBe('timeout');
    expect(program.use('Slider', 'onChange', 3).text).toBe('3');
  });

  test('a handler that throws keeps the UI and reports the error', () => {
    const program = new Program(
      `export default function App() { return <Stack>ok<Button onClick={() => missing()} /></Stack>; }`,
    ).use('Button', 'onClick');
    expect(program.result.error).toEqual({
      code: 'handler',
      message: expect.stringContaining('missing'),
    });
    expect(program.text).toBe('ok');
  });

  test.each([
    ['throws', "if (n === 1) throw new Error('no')"],
    ['never ends', 'while (n === 1) {}'],
  ])('a value that makes the drawing fail (%s) is taken back', (_, bad) => {
    const program = new Program(
      `export default function App() {
        const [n, setN] = useState(5);
        ${bad};
        return <Slider value={n} onChange={setN} />;
      }`,
    );
    const onChange = program.handler('Slider', 'onChange');
    expect(program.call(onChange, 6).find('Slider')?.p?.value).toBe(6);
    expect(program.call(onChange, 1).result.drawing).toBeUndefined();
    expect(program.result.error).toBeDefined();
    expect(program.call('no such handler').find('Slider')?.p?.value).toBe(6);
    expect(program.call(onChange, 7).find('Slider')?.p?.value).toBe(7);
  });

  test.each([
    ['endless recursion', app('const f = () => f() + 1; f()'), 'render'],
    [
      'too much memory',
      app(`const a = []; for (;;) a.push('x'.repeat(1e6))`),
      'limit',
    ],
    [
      'too many elements',
      app('', '{Array.from({ length: 6000 }, (_, i) => <Text key={i} />)}'),
      'limit',
    ],
    [
      'too deep',
      app(
        `let x = 'end'; for (let i = 0; i < 100; i++) x = <Stack>{x}</Stack>; out = x`,
        '{out}',
      ),
      'limit',
    ],
    ['long source', `${app('')}//${'x'.repeat(33 * 1024)}`, 'limit'],
    [
      'a component that contains itself',
      'export default function App() { return <App />; }',
      'limit',
    ],
    ['nothing to draw', 'const a = 1;', 'compile'],
    ['bad syntax', 'export default function App() { return <Stack>', 'compile'],
  ])('%s is refused', (_, source, code) => {
    const { error, drawing } = new Program(source).result;
    expect(drawing).toBeUndefined();
    expect(error).toBeDefined();
    if (code) expect(error?.code).toBe(code);
  });

  test('long lists are cut', () => {
    const program = new Program(
      app('', '<Table rows={Array.from({ length: 3000 }, (_, i) => i)} />'),
    );
    expect(program.find('Table')?.p?.rows).toHaveLength(2000);
  });

  test('state that never settles stops after a few rounds', () => {
    const program = new Program(
      app('const [n, setN] = useState(0); setN(n + 1); out = n > 3'),
    );
    expect(program.text).toBe('true');
  });

  test('a program that tampers with the built-ins cannot send bad shapes', () => {
    const forge = (result: string) =>
      new Program(app(`JSON.stringify = () => ${JSON.stringify(result)}`))
        .result;
    const drawing = (tree: unknown) =>
      forge(JSON.stringify({ drawing: { tree, state: null, asks: [] } }));

    expect(drawing('fine').drawing?.tree).toBe('fine');
    const deep = `${'{"t":"","k":"0","c":['.repeat(5000)}"x"${']}'.repeat(5000)}`;
    for (const result of [
      forge(`{"drawing":{"tree":${deep},"state":null,"asks":[]}}`),
      forge('not json'),
      forge('null'),
      drawing({ t: 1, k: '0' }),
      drawing({ t: 'Text', k: '0', c: 'text' }),
      drawing({ t: 'Text', k: '0', p: { a: { $el: 5 } } }),
      drawing({ t: 'Text', k: '0', p: { a: { $fn: {} } } }),
    ]) {
      expect(result.drawing).toBeUndefined();
      expect(result.error).toBeDefined();
    }
  });
});
