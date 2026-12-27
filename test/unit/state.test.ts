import { describe, expect, test } from 'vitest';
import { Program } from './helpers.js';

const app = (hooks: string, jsx: string) =>
  `export default function App() { ${hooks}; return <Stack>${jsx}</Stack>; }`;

describe('a longer version of the program', () => {
  const version = (extra = '') =>
    app(
      'const [n, setN] = useState(1)',
      `<Slider value={n} onChange={setN} />${extra}`,
    );

  test('keeps what the user has set', () => {
    const program = new Program(version()).use('Slider', 'onChange', 9);
    program.load(version('<Text content="more" />'));
    expect(program.find('Slider')?.p?.value).toBe(9);
    expect(program.text).toBe('more');
  });

  test('that fails leaves the running one alone', () => {
    const program = new Program(version()).use('Slider', 'onChange', 9);
    const onChange = program.handler('Slider', 'onChange');
    expect(
      program.load('export default () => missing').result.error?.code,
    ).toBe('render');
    expect(program.load('export default (').result.error?.code).toBe('compile');
    expect(
      program.load(version('{(() => { while (true) {} })()}')).result.error
        ?.code,
    ).toBe('timeout');
    expect(
      program.load(version('{Array.from({ length: 9000 }, () => "x")}')).result
        .error?.code,
    ).toBe('limit');
    expect(program.call(onChange, 10).find('Slider')?.p?.value).toBe(10);
  });

  test('that fails takes back what it did to the state', () => {
    const start = `const [name, setName] = useState(''); const ref = useRef(0);`;
    const jsx = `<Text content={name + ref.current} /><Slider onChange={(x) => { ref.current++; setName(x); }} />`;
    const program = new Program(app(start, jsx)).use(
      'Slider',
      'onChange',
      'user',
    );
    program.load(
      app(
        `${start} if (name) { ref.current = 99; setName('changed'); }`,
        `${jsx}{name === 'changed' && missing()}`,
      ),
    );
    expect(program.result.drawing).toBeUndefined();
    expect(program.call('no such handler').text).toBe('user1');
  });

  test('does not run the same effects again', () => {
    const start = `const [name, setName] = useState(''); const [page, setPage] = useState(1); const filter = { q: 1 };
      useEffect(() => setName('default'), []); useEffect(() => setPage(1), [filter.q]);`;
    const jsx = `{name}/{page}<Slider onChange={setName} /><Button onClick={() => setPage(page + 1)} />`;
    const program = new Program(app(start, jsx));
    expect(program.text).toBe('default/1');
    program.use('Slider', 'onChange', 'typed').use('Button', 'onClick');
    program.load(app(start, `${jsx}<Text content=" more" />`));
    expect(program.text).toBe('typed/2 more');
    expect(program.use('Button', 'onClick').text).toBe('typed/3 more');
  });

  test('keeps a list the same when it gets a neighbour', () => {
    const start = `const Row = () => { const [t, setT] = useState('first'); return <><Text content={t} /><Slider onChange={setT} /></>; };`;
    const list = `{['a', 'b'].map((key) => <Row key={key} />)}`;
    const source = (jsx: string) => `${start} ${app('', jsx)}`;
    const program = new Program(source(list)).use(
      'Slider',
      'onChange',
      'typed',
    );
    const before = program.find('Stack')?.c?.[0];
    const handler = program.handler('Slider', 'onChange');
    program.load(source(`${list}<Text content=" more" />`));
    expect(program.text).toBe('typedfirst more');
    expect(program.find('Stack')?.c?.[0]).toEqual(before);
    expect(program.handler('Slider', 'onChange')).toBe(handler);
  });

  test('another program starts from nothing', () => {
    const program = new Program(
      app(`const [x, setX] = useState('x')`, '{x}<Slider onChange={setX} />'),
    ).use('Slider', 'onChange', 'user');
    program.replace(
      app('const [rows] = useState([1, 2])', '{rows.map((r) => r)}'),
    );
    expect(program.text).toBe('12');
  });
});

describe('another sandbox', () => {
  const source = `export default function App() {
    const [data, setData] = useState({ n: 0 });
    const [order] = useState(() => Math.random());
    const shuffled = useMemo(() => Math.random(), []);
    const clicks = useRef(0);
    const next = {
      n: data.n + 1, set: new Set(['a']), map: new Map([[1, { $: 'x' }]]), date: new Date(5),
      odd: [NaN, -0, Infinity, undefined], nothing: undefined, ['__proto__']: { own: 1 },
    };
    const all = () => [data.n, data.set?.has('a'), data.map?.get(1).$, data.date?.getTime(),
      Object.is(data.odd?.[1], -0), String(data.odd?.[0]), 'nothing' in data, order, shuffled, clicks.current,
      Object.keys(data).length, Object.getPrototypeOf(data) === Object.prototype];
    return <Stack>{all().join()}<Button onClick={() => { clicks.current++; setData(next); }} /></Stack>;
  }`;

  test('continues exactly where the first one was', () => {
    const first = new Program(source).use('Button', 'onClick');
    expect(first.text).toMatch(/^1,true,x,5,true,NaN,true,.*,1,7,true$/);
    const second = first.moved(source);
    expect(second.text).toBe(first.text);
    expect(second.tree).toEqual(first.tree);
    expect(second.use('Button', 'onClick').text).toMatch(/^2,/);
  });

  test('does not run effects again whose objects are new', () => {
    const paged = app(
      `const [page, setPage] = useState(1); const [filter] = useState({ q: '' });
       useEffect(() => setPage(1), [filter])`,
      '{page}<Button onClick={() => setPage(page + 1)} />',
    );
    const program = new Program(paged).use('Button', 'onClick');
    const moved = program.moved(paged);
    expect(moved.text).toBe('2');
    expect(moved.use('Button', 'onClick').text).toBe('3');
  });

  test('knows an object again that is in two places', () => {
    const chosen = app(
      `const [rows] = useState([{ n: 'a' }, { n: 'b' }]); const [row, setRow] = useState(rows[0]);
       const [other, setOther] = useState(null)`,
      `{rows.map((r) => r.n + (r === row ? '*' : '') + (r === other ? '!' : ''))}
       <Button onClick={() => { setOther(rows[1]); }} />`,
    );
    const program = new Program(chosen).use('Button', 'onClick');
    expect(program.text).toBe('a*b!');
    expect(program.moved(chosen).text).toBe('a*b!');
    // A failed change goes back without losing it either.
    expect(program.load('export default (').result.error).toBeDefined();
    expect(program.call('no such handler').text).toBe('a*b!');
  });

  test('knows a constant again that nobody has changed', () => {
    const constant = `const ITEMS = [{ n: 'a' }, { n: 'b' }]; ${app(
      'const [item] = useState(ITEMS[1]); const [n, setN] = useState(0)',
      "{ITEMS.map((i) => i.n + (i === item ? '*' : ''))}{n}<Slider onChange={setN} />",
    )}`;
    const program = new Program(constant).use('Slider', 'onChange', 3);
    expect(program.moved(constant).text).toBe('ab*3');
    expect(program.load(`${constant} `).text).toBe('ab*3');
  });

  test('survives a cycle', () => {
    const cycle = app(
      'const [a] = useState(() => { const a = { n: 1 }; a.self = a; return a; })',
      '{String(a.self === a)}{a.self.self.n}<Button onClick={() => {}} />',
    );
    expect(new Program(cycle).moved(cycle).text).toBe('true1');
  });

  test('is told when something is missing', () => {
    const withFunction = (used: string) =>
      new Program(
        app(
          'const [f, setF] = useState(() => () => 1); const [n, setN] = useState(0)',
          `{f()}{n}<Button onClick={() => ${used}} />`,
        ),
      ).use('Button', 'onClick').result.drawing;
    // The program makes this function again by itself.
    expect(withFunction('setN(2)')).toMatchObject({ lossy: false });
    expect(withFunction('setF(() => () => 2)')).toMatchObject({ lossy: true });
  });

  test('gets no state that is too large', () => {
    const large = new Program(app(`useState('x'.repeat(300 * 1024))`, ''));
    expect(large.result.drawing).toMatchObject({ state: null, lossy: true });
    const memo = new Program(
      app(`useState(1); useMemo(() => 'x'.repeat(300 * 1024), [])`, ''),
    );
    expect(memo.result.drawing?.state).not.toBeNull();
  });
});

test('a value too large to save can be taken back', () => {
  const program = new Program(
    app(
      'const [n, setN] = useState(1); const big = useState(() => "x".repeat(300 * 1024))',
      '{"y".repeat(n).split("")}<Slider onChange={setN} />',
    ),
  );
  const onChange = program.handler('Slider', 'onChange');
  expect(program.call(onChange, 9000).result.error?.code).toBe('limit');
  expect(program.call(onChange, 3).text).toBe('yyy');
});
