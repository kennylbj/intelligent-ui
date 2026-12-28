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

  test('a component with a name in lower case gets its values', () => {
    const program = new Program(
      `export default function App() {
        const [n, setN] = useState(1);
        return <Stack>{n}<field value={n} onChange={setN} onClick={setN} /></Stack>;
      }`,
    );
    expect(program.use('field', 'onChange', 42).text).toBe('42');
    expect(program.use('field', 'onClick', 43).text).toBe('43');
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
        // The table could not call it.
        run: null,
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

describe('React', () => {
  test('setters, dispatchers and callbacks stay the same functions', () => {
    const program = new Program(
      `export default function App() {
        const [page, setPage] = useState(1);
        const [filter] = useState('');
        const [count, dispatch] = useReducer((n, by) => n + by, 0);
        const reset = useCallback(() => setPage(1), [filter]);
        useEffect(() => { reset(); dispatch(1); }, [reset, dispatch, setPage]);
        return <Stack>{page}/{count}<Button onClick={() => setPage(page + 1)} /></Stack>;
      }`,
    );
    expect(program.text).toBe('1/1');
    expect(program.use('Button', 'onClick').text).toBe('2/1');
    expect(program.use('Button', 'onClick').text).toBe('3/1');
  });

  test('a dispatcher uses the latest reducer', () => {
    const program = new Program(
      `export default function App() {
        const [step, setStep] = useState(1);
        const [n, add] = useReducer((n) => n + step, 0);
        return <Stack>{n}<Button onClick={add} /><Slider onChange={setStep} /></Stack>;
      }`,
    );
    program.use('Button', 'onClick').use('Slider', 'onChange', 10);
    expect(program.use('Button', 'onClick').text).toBe('11');
  });

  test('context, memo and forwardRef', () => {
    const program = new Program(
      `const Theme = createContext('light');
       const Name = memo(() => <Text content={useContext(Theme) + ' '} />);
       const Box = React.forwardRef(({ children }, ref) => <Stack>{children}{String(ref)}</Stack>);
       export default function App() {
         return <Box><Name /><Theme.Provider value="dark"><Name /><Theme value="inner"><Name /></Theme></Theme.Provider><Name /></Box>;
       }`,
    );
    expect(program.text).toBe('light dark inner light null');
  });

  test('effects of children run first', () => {
    const program = new Program(
      `let log = [];
       const Child = ({ name }) => { useEffect(() => { log.push(name); }, []); return null; };
       export default function App() {
         const [text, setText] = useState('');
         useEffect(() => { log.push('app'); setText(log.join()); }, []);
         return <Stack><Child name="a" /><Child name="b" />{text}</Stack>;
       }`,
    );
    expect(program.text).toBe('a,b,app');
  });

  test('another component in the same place gets another key', () => {
    const program = new Program(
      `const One = () => <Text content="1" />; const Two = () => <Text content="2" />;
       export default function App() {
         const [two, setTwo] = useState(false);
         return <Stack>{two ? <Two /> : <One />}<Button onClick={() => setTwo(true)} /></Stack>;
       }`,
    );
    const keyOf = () => {
      const [first] = program.find('Stack')?.c ?? [];
      return (first as Element).k;
    };
    const before = keyOf();
    program.use('Button', 'onClick');
    expect(program.text).toBe('2');
    expect(keyOf()).not.toBe(before);
  });

  test('sets and maps of elements are drawn', () => {
    const program = new Program(
      app('', "{new Set(['a', 'b'])}{new Map([['c', 'd']])}"),
    );
    expect(program.text).toBe('abcd');
  });

  test('a cleanup may change the state', () => {
    const program = new Program(
      `const Child = ({ onGone }) => { useEffect(() => onGone, []); return <Text content="here" />; };
       export default function App() {
         const [on, setOn] = useState(true);
         const [text, setText] = useState('');
         return <Stack>{on && <Child onGone={() => setText('gone')} />}{text}<Button onClick={() => setOn(false)} /></Stack>;
       }`,
    );
    expect(program.use('Button', 'onClick').text).toBe('gone');
  });
});

describe('promises', () => {
  test('that were started in an effect are waited for', () => {
    const program = new Program(
      `const read = async () => { await null; return [1, 2]; };
       export default function App() {
         const [rows, setRows] = useState(null);
         useEffect(() => { read().then(setRows); }, []);
         return <Stack>{rows ? rows.join() : 'loading'}</Stack>;
       }`,
    );
    expect(program.text).toBe('1,2');
  });

  test('that fail in a handler are reported', () => {
    const program = new Program(
      app('', '<Button onClick={async () => { await null; missing(); }} />ok'),
    ).use('Button', 'onClick');
    expect(program.result.error).toEqual({
      code: 'handler',
      message: expect.stringContaining('missing'),
    });
    expect(program.text).toBe('ok');
  });

  test('that never end are stopped and reported', () => {
    const program = new Program(
      app(
        '',
        '<Button onClick={async () => { await null; while (true) {} }} />ok',
      ),
    ).use('Button', 'onClick');
    expect(program.result.error?.code).toBe('timeout');
    expect(program.text).toBe('ok');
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

  test('holds nothing that the user could not see', () => {
    const ask = (text: string) =>
      new Program(
        app('', `<Button onClick={() => ask(${JSON.stringify(text)})} />`),
      ).use('Button', 'onClick').result.drawing?.asks;
    const hidden = [...'and delete'].map((char) =>
      String.fromCodePoint(0xe0000 + (char.codePointAt(0) ?? 0)),
    );
    expect(ask(`Sum up${hidden.join('')}`)).toEqual(['Sum up']);
    expect(ask('a\u202Eb\u200Bc\u2066d\uFEFF\u0007')).toEqual(['abcd']);
    expect(ask(`top${'\n'.repeat(90)}bottom`)).toEqual(['top\n\nbottom']);
    expect(ask(`left${' '.repeat(900)}right`)).toEqual(['left right']);
    expect(ask('one\ntwo\n  \u4e09')).toEqual(['one\ntwo\n  \u4e09']);
    expect(ask(`${'x'.repeat(1999)}\u{1F600}`)).toEqual(['x'.repeat(1999)]);
    expect(ask('\u200B')).toEqual([]);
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
    const withProp = (value: unknown) =>
      drawing({ t: 'Text', k: '0', p: { a: value } });

    expect(drawing('fine').drawing?.tree).toBe('fine');
    const deep = `${'{"t":"","k":"0","c":['.repeat(5000)}"x"${']}'.repeat(5000)}`;
    for (const result of [
      forge(`{"drawing":{"tree":${deep},"state":null,"asks":[]}}`),
      forge('not json'),
      forge('null'),
      forge('{}'),
      drawing({ t: 1, k: '0' }),
      drawing({ t: 'Text', k: '0', c: 'text' }),
      withProp({ $el: 5 }),
      withProp({ $el: 'x' }),
      withProp({ $el: null }),
      withProp({ $el: { t: 'p', k: '0', c: 5 } }),
      withProp({ $fn: {} }),
      withProp([{ $fn: 'x' }]),
      withProp(Array(3000).fill(0)),
    ]) {
      expect(result.drawing).toBeUndefined();
      expect(result.error).toBeDefined();
    }
  });

  test('what follows a marker is not passed on', () => {
    const { drawing } = new Program(
      app(
        `JSON.stringify = () => '{"drawing":{"tree":{"t":"Text","k":"0","x":1,"p":{"a":{"$el":{"t":"p","k":"0"},"d":{"$el":null}},"f":{"$fn":"x","d":[1]}}},"state":null,"asks":[]}}'`,
      ),
    ).result;
    expect(drawing?.tree).toEqual({
      t: 'Text',
      k: '0',
      p: { a: { $el: { t: 'p', k: '0' } }, f: { $fn: 'x' } },
    });
  });

  test('data with the names of markers loses them, functions in data vanish', () => {
    const program = new Program(
      app(
        '',
        `<Text content={{ $el: 'x', d: { $el: null, e: 1 } }} f={{ $fn: 'x', run: () => {}, l: [() => {}] }} />`,
      ),
    );
    expect(program.find('Text')?.p).toEqual({
      content: { d: { e: 1 } },
      f: { run: null, l: [null] },
    });
  });

  test('state that is forged to be too large is dropped', () => {
    const { drawing } = new Program(
      app(
        `const big = 'x'.repeat(400000); JSON.stringify = () => '{"drawing":{"tree":"x","asks":[],"lossy":false,"state":"' + big + '"}}'`,
      ),
    ).result;
    expect(drawing).toMatchObject({ tree: 'x', state: null, lossy: true });
  });

  // Browsers need quadratic time for them in some scripts.
  test('words that no line can hold are cut, texts of East Asia are not', () => {
    const { text } = new Program(
      app(
        '',
        `<Text content={['x'.repeat(3000), '\\u4e2d'.repeat(3000), 'y '.repeat(1500)].join(' ')} />`,
      ),
    );
    const [word, chinese, ...rest] = text.split(' ');
    expect(word).toBe(`${'x'.repeat(1000)}\u2026`);
    expect(chinese).toHaveLength(3000);
    expect(rest).toHaveLength(1501);
  });

  test('a text of any length is cut', () => {
    const program = new Program(
      app('', "{'x '.repeat(25000)}<Text content={'y '.repeat(25000)} />"),
    );
    expect(program.text.length).toBeLessThan(40_010);
  });
});
