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

  test('with a mistake that only QuickJS sees changes nothing', () => {
    const program = new Program(version()).use('Slider', 'onChange', 5);
    for (const end of [
      '\nconst mon',
      '\nconst a = 1; const a = 2;',
      '\n/(/;',
    ]) {
      program.load(version() + end);
      expect(program.result.error?.code).toBe('compile');
    }
    expect(program.load(`${version()}\nconst mon = 1;`).text).toBe('');
    expect(program.find('Slider')?.p?.value).toBe(5);
    program.use('Slider', 'onChange', 6).load(`${version()}\nconst mon`);
    expect(program.call('no such handler').find('Slider')?.p?.value).toBe(6);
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

describe.each<[string, (program: Program, source: string) => Program]>([
  ['a longer version', (program, source) => program.load(`${source}\n// more`)],
  ['another sandbox', (program, source) => program.moved(source)],
])('%s keeps', (_, goOn) => {
  /** Draws, clicks every button once, and compares with the next one. */
  const check = (source: string, expected: string) => {
    const program = new Program(source).use('Button', 'onClick');
    expect(program.text).toBe(expected);
    const next = goOn(program, source);
    expect(next.result.error).toBeUndefined();
    expect(next.text).toBe(expected);
    return next;
  };

  test('which of the rows was chosen', () => {
    check(
      app(
        `const [rows] = useState([{ n: 'a' }, { n: 'b' }]); const [sel, setSel] = useState(rows[0]);
         const find = useCallback(() => rows.indexOf(sel), [rows, sel]);
         if (!rows.includes(sel)) setSel(rows[0])`,
        `{rows[rows.indexOf(sel)].n}{rows.find((r) => r === sel).n}{find()}<Button onClick={() => setSel(rows[1])} />`,
      ),
      'bb1',
    );
  });

  test('which of the constants was chosen', () => {
    check(
      `const STEPS = [{ t: 'one', tags: ['x'] }, { t: 'two', tags: ['y'] }]; const MORE = { list: STEPS };
       ${app(
         `const [step, setStep] = useState(STEPS[0]); const [tags, setTags] = useState([]);
          const i = STEPS.findIndex((s) => s === step)`,
         `{STEPS[i].t}{MORE.list.indexOf(step)}{tags.map((t) => STEPS.findIndex((s) => s.tags === t))}
          <Button onClick={() => { setStep(STEPS[1]); setTags([STEPS[1].tags]); }} />`,
       )}`,
      'two11',
    );
  });

  test.each([
    [
      'a row',
      `const ROWS = [{ n: 'a' }, { n: 'b' }];`,
      `const [rows, set] = useState(ROWS)`,
      `const next = [...rows]; next[1].n = 'X'; set(next);`,
      `rows.map((r) => r.n).join('')`,
      'aX',
    ],
    [
      'a cell',
      `const GRID = [['a', 'b'], ['c', 'd']];`,
      `const [grid, set] = useState(GRID)`,
      `const next = grid.slice(); next[0][1] = 'X'; set(next);`,
      `grid.flat().join('')`,
      'aXcd',
    ],
    [
      'a field of a field',
      `const FORM = { name: 'n', address: { city: 'old' } };`,
      `const [form, set] = useState(FORM)`,
      `const next = { ...form }; next.address.city = 'new'; set(next);`,
      `form.name + form.address.city`,
      'nnew',
    ],
    [
      'the list itself',
      `const ITEMS = ['a']; const NAMES = new Set(['p']); const DAY = new Date(0);`,
      `const [items] = useState(ITEMS); const [names] = useState(NAMES); const [day] = useState(DAY); const [, set] = useState(0)`,
      `items.push('b'); names.add('q'); day.setTime(5); set(1);`,
      `[...items, ...names, day.getTime()].join('')`,
      'abpq5',
    ],
    [
      'something far below, with a way back',
      `const TREE = { n: 'a', kids: [{ n: 'b', kids: [{ n: 'c', kids: [] }] }] }; TREE.kids[0].up = TREE;`,
      `const [tree, set] = useState(TREE)`,
      `tree.kids[0].kids[0].n = 'X'; set({ ...tree });`,
      `tree.n + tree.kids[0].kids[0].n + tree.kids[0].up.kids[0].kids[0].n`,
      'aXX',
    ],
  ])(
    'a constant that was changed in place: %s',
    (_, constants, hooks, change, shown, expected) => {
      check(
        `${constants} ${app(hooks, `{${shown}}<Button onClick={() => { ${change} }} />`)}`,
        expected,
      );
    },
  );

  test('which entry of a Map or a Set was chosen', () => {
    check(
      `const BY_ID = new Map([['x', { n: 1 }], ['y', { n: 2 }]]); const ALL = new Set([{ n: 3 }, { n: 4 }]);
       ${app(
         'const [one, setOne] = useState(null); const [two, setTwo] = useState(null)',
         `{[...BY_ID.values(), ...ALL].map((r) => r.n + (r === one || r === two ? '*' : ''))}
          <Button onClick={() => { setOne(BY_ID.get('y')); setTwo([...ALL][0]); }} />`,
       )}`,
      '12*3*4',
    );
  });

  test('the choice below a memo that can not be written down', () => {
    check(
      `const Orders = () => {
         const [orders] = useState([{ n: 'o1' }, { n: 'o2' }, { n: 'o3' }]); const [current, setCurrent] = useState(null);
         return <>{current?.n ?? 'none'}{orders.indexOf(current)}<Button onClick={() => setCurrent(orders[0])} /></>;
       };
       ${app(
         `const [rows] = useState([{ n: 'a' }, { n: 'b' }]); const [q] = useState('');
          const isMatch = useCallback((r) => r.n.includes(q), [q]);
          const visible = useMemo(() => rows.filter(isMatch).map((r) => ({ r })), [rows, isMatch])`,
         '{visible.length}<Orders />',
       )}`,
      '2o10',
    );
  });

  test('effects without a list running', () => {
    const next = check(
      app(
        `const [n, setN] = useState(1); const save = useRef(null);
         useEffect(() => { save.current = () => setN((x) => x + 1); })`,
        '{n}<Button onClick={() => save.current()} />',
      ),
      '2',
    );
    expect(next.use('Button', 'onClick').text).toBe('3');
  });

  test('rows that were made once from constants', () => {
    check(
      `const ITEMS = [{ n: 1 }, { n: 2 }, { n: 3 }];
       ${app(
         `const rows = useMemo(() => ITEMS.filter((i) => i.n > 1).map((i) => ({ i })), []);
          const [sel, setSel] = useState(null)`,
         `{rows.map((r) => r.i.n + (r === sel ? '*' : '') + (ITEMS.includes(r.i) ? '' : '?'))}<Button onClick={() => setSel(rows[1])} />`,
       )}`,
      '23*',
    );
  });

  test('a function that was chosen', () => {
    const next = check(
      `const byName = () => 'name'; const byPrice = () => 'price';
       ${app(
         'const [sort, setSort] = useState(() => byName)',
         '{sort()}{sort === byPrice ? "!" : ""}<Button onClick={() => setSort(() => byPrice)} />',
       )}`,
      'price!',
    );
    expect(next.result.drawing?.lossy).toBe(false);
  });

  test('objects that lead back to each other', () => {
    check(
      app(
        `const [nodes, setNodes] = useState(() => {
           const list = Array.from({ length: 200 }, (_, i) => ({ i }));
           list.forEach((node, i) => { node.next = list[i + 1]; node.back = list[i - 1]; });
           return list;
         })`,
        '{nodes[1].back === nodes[0] && nodes[0].next === nodes[1] ? nodes.length : "lost"}<Button onClick={() => setNodes(nodes.slice(1))} />',
      ),
      '199',
    );
  });
});

describe('a longer version', () => {
  test('keeps even what is not data', () => {
    const source = app(
      `const [dialog, setDialog] = useState(null); const [icon, setIcon] = useState(<Tag text="one" />);
       const last = useRef(null)`,
      `{icon}{dialog ? dialog.run(1) : 'none'}{last.current?.()}
       <Button onClick={() => { const n = 5; setDialog({ run: (x) => x + n }); setIcon(<Tag text="two" />); last.current = () => 'ref'; }} />`,
    );
    const program = new Program(source).use('Button', 'onClick');
    program.load(`${source}\n// more`);
    expect(program.text).toBe('6ref');
    expect(program.find('Tag')?.p?.text).toBe('two');
  });

  test('knows which row was chosen when rows hold functions', () => {
    const source = app(
      `const [rows] = useState([{ n: 'a', f: () => 1 }, { n: 'b', f: () => 2 }]);
       const [sel, setSel] = useState(rows[0])`,
      '{rows.map((r) => r.n)}{rows.find((r) => r === sel).f()}<Button onClick={() => setSel(rows[1])} />',
    );
    const program = new Program(source).use('Button', 'onClick');
    expect(program.load(`${source}\n// more`).text).toBe('ab2');
    expect(program.load(`${source}\n// and more`).text).toBe('ab2');
  });

  test('that fails leaves the choice in the one before', () => {
    const source = (extra: string) =>
      `const ITEMS = [{ n: 'a' }, { n: 'b' }];
       ${app('const [sel, setSel] = useState(null)', `{ITEMS.map((i) => i.n + (i === sel ? '*' : ''))}<Button onClick={() => setSel(ITEMS[1])} />${extra}`)}`;
    const program = new Program(source('')).use('Button', 'onClick');
    expect(program.load(source('{missing}')).result.error).toBeDefined();
    expect(program.call('no such handler').text).toBe('ab*');
    expect(program.load(source('{"!"}')).text).toBe('ab*!');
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
    const ref = new Program(app('useRef(() => 1)', 'x'));
    expect(ref.result.drawing).toMatchObject({ lossy: false });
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
