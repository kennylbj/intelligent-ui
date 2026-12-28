// @vitest-environment jsdom
import guest from 'virtual:guest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { type ReactNode, StrictMode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
  type FromWorker,
  PROTOCOL,
  type ToWorker,
} from '../../src/core/protocol.js';
import { defineKit, defineSpec, useDraft } from '../../src/kit/index.js';
import {
  IntelligentUI,
  type IntelligentUIProps,
} from '../../src/react/index.js';
import { pace } from '../../src/react/pace.js';
import { Engine, startQuickJS } from '../../src/sandbox/engine.js';
import { wasmBinary } from './quickjs.js';

/** The real sandbox, on this side of the Worker boundary. */
class InPage {
  static all: InPage[] = [];
  onmessage: ((event: { data: FromWorker }) => void) | null = null;
  onerror: unknown = null;
  ended = false;
  readonly got: ToWorker[] = [];
  private engine: Engine | undefined;

  constructor() {
    InPage.all.push(this);
    void startQuickJS(wasmBinary).then((quickjs) => {
      this.engine = new Engine(quickjs, guest);
      this.send({ type: 'ready', protocol: PROTOCOL });
    });
  }
  private send(data: FromWorker) {
    if (!this.ended) this.onmessage?.({ data });
  }
  postMessage(message: ToWorker) {
    this.got.push(message);
    setTimeout(() => {
      if (this.ended || !this.engine) return;
      const result =
        message.type === 'load'
          ? this.engine.load(message)
          : this.engine.call(message);
      this.send({ id: message.id, ...result });
    });
  }
  terminate() {
    this.ended = true;
  }
}

/** Every text that a component was asked to draw. */
let drawn: string[] = [];

const kit = defineKit(
  defineSpec({
    Stack: { about: '', props: { children: 'children' } },
    Text: { about: '', props: { content: 'string' } },
    Button: { about: '', props: { label: 'string', onClick: 'action' } },
    Input: { about: '', props: { label: 'string', value: 'bind:string' } },
    Fragile: { about: '', props: { broken: 'boolean?' } },
    Card: { about: '', props: { onClick: 'action', children: 'children' } },
    List: { about: '', props: { rows: 'object[]' } },
  }),
  {
    Stack: ({ children }) => <div>{children}</div>,
    Text: ({ content }) => {
      drawn.push(content);
      return <span>{content}</span>;
    },
    Button: ({ label, onClick }) => (
      <button type="button" onClick={onClick}>
        {label}
      </button>
    ),
    Input: ({ label, value, onChange }) => {
      const [draft, send] = useDraft(value, onChange);
      return (
        <input
          aria-label={label}
          value={draft}
          onChange={(event) => send(event.target.value)}
        />
      );
    },
    Fragile: ({ broken }) => {
      if (broken) throw new Error('broken');
      return <i>whole</i>;
    },
    Card: ({ onClick, children }) => <div onClick={onClick}>{children}</div>,
    List: ({ rows }) =>
      rows.map(({ id, text }) => <p key={String(id)}>{text as ReactNode}</p>),
  },
);

let errors: string[];
let asks: string[];
let props: Omit<IntelligentUIProps, 'source'>;

beforeEach(() => {
  InPage.all = [];
  drawn = [];
  errors = [];
  asks = [];
  props = {
    kit,
    createWorker: () => new InPage() as unknown as Worker,
    onError: ({ code, message }) => errors.push(`${code} ${message}`),
    onAsk: (text) => asks.push(text),
    placeholder: 'loading',
    fallback: 'failed',
  };
});
afterEach(cleanup);

/** Shows a source, and returns a way to show the next one in its place. */
const show = (source: string, streaming = false) => {
  const ui = (now: string, growing: boolean) => (
    <IntelligentUI {...props} source={now} streaming={growing} />
  );
  const view = render(ui(source, streaming));
  const box = view.container;
  const seen = new Set<string>();
  new MutationObserver(() => seen.add(box.textContent ?? '')).observe(box, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  return {
    ...view,
    /** Every text that was on screen since. */
    seen,
    update: (next: string, growing = false) => {
      seen.clear();
      view.rerender(ui(next, growing));
    },
    shows: (text: string) =>
      waitFor(() => expect(box.textContent).toBe(text), { timeout: 3000 }),
  };
};

// Errors are reported from an effect, just after what comes with them is shown.
const reports = (...list: string[]) =>
  waitFor(() => expect(errors).toEqual(list));

const quiet = () => act(() => new Promise((done) => setTimeout(done, 150)));

const app = (jsx: string, before = '') =>
  `export default function App() { ${before}; return (<Stack>${jsx}</Stack>); }`;

const counter = app(
  `<Text content={'n' + n} /><Button label="add" onClick={() => { setN(n + 1); ask('q' + n); }} />`,
  'const [n, setN] = useState(0)',
);

describe('a reply that has just finished', () => {
  // The last piece of a stream can be a program that doesn't run on its own.
  test.each([
    [
      'when the program ends with its export',
      `const App = () => (<Stack><Text content="main" /></Stack>);\n\nexport default App;\n`,
      ' App;\n',
    ],
    [
      'when a helper comes last',
      `export default function App() { return (<Stack><Text content={mark('main')} /></Stack>); }\nfunction mark(x) { return x; }\n`,
      '{ return x',
    ],
  ])('never flashes the fallback %s', async (_, source, cut) => {
    const view = show(source.slice(0, source.indexOf('</Stack>')), true);
    await quiet();
    view.update(source.slice(0, source.lastIndexOf(cut)), true);
    await quiet();
    view.update(source);
    await view.shows('main');
    expect([...view.seen].filter((text) => /failed/.test(text))).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('keeps the field that the user is in', async () => {
    const source = app(
      `{['a', 'b'].map((k) => <Input key={k} label={k} value={v[k] ?? ''} onChange={(x) => setV({ ...v, [k]: x })} />)}<Text content={'v=' + v.a} />`,
      'const [v, setV] = useState({ a: "" })',
    );
    const view = show(source.slice(0, source.indexOf('<Text')), true);
    const input = await screen.findByLabelText<HTMLInputElement>('a');
    input.focus();
    fireEvent.change(input, { target: { value: 'typed' } });
    await quiet();
    view.update(source);
    await view.shows('v=typed');
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('typed');
  });

  test('shows the placeholder instead of an empty layout', async () => {
    const source = app('{null}<Text content="one" /><Text content="two" />');
    const view = show(source.slice(0, source.indexOf('<Text')), true);
    await quiet();
    expect(InPage.all[0]?.got).toHaveLength(1);
    expect(view.container.textContent).toBe('loading');
    view.update(source.slice(0, source.indexOf('<Text content="two"')), true);
    await view.shows('one');
  });
});

describe('what the user typed stays', () => {
  const field = (end: string) =>
    `export default function App() { const [v, setV] = useState(''); return (<Stack><Input label="a" value={v} onChange={setV} />${end}`;
  const type = async (value: string) => {
    const input = await screen.findByLabelText('a');
    fireEvent.change(input, { target: { value } });
    await quiet();
  };

  // Hosts put a line break after the last line, or let the first characters
  // of the closing fence through.
  test.each([
    ['with a line break at the end', '\n'],
    ['with a part of the closing fence', '\n``'],
  ])('while the reply grows %s', async (_, end) => {
    const view = show(field('<b>1</b>') + end, true);
    await type('typed');
    view.update(field('<b>1</b><b>2</b>') + end, true);
    await view.shows('12');
    view.update(field('<b>1</b><b>2</b></Stack>); }') + end, true);
    await quiet();
    view.update(field('<b>1</b><b>2</b></Stack>); }'));
    await quiet();
    expect(screen.getByLabelText<HTMLInputElement>('a').value).toBe('typed');
  });

  test('when a helper follows after the component', async () => {
    const source = `${field('{v}</Stack>); }')}\nconst months = 12;`;
    const view = show(source.slice(0, source.indexOf('\nconst')), true);
    await type('typed');
    view.update(source.slice(0, source.indexOf('ths')), true);
    await quiet();
    view.update(source);
    await quiet();
    expect(view.container.textContent).toBe('typed');
    expect(errors).toEqual([]);
  });
});

describe('a finished reply', () => {
  // The effect filled the variable of the version before.
  const forgetful = `let cache = null;
    export default function App() {
      const [ready, setReady] = useState(false);
      useEffect(() => { cache = [1, 2]; setReady(true); }, []);
      return (<Stack><Text content={ready ? cache.length : 'no'} /><Text content="!" /></Stack>);
    }`;
  const begun = forgetful.slice(0, forgetful.indexOf('<Text content="!"'));

  test('that does not work with the state so far starts without it', async () => {
    const view = show(begun, true);
    await view.shows('2');
    view.update(forgetful);
    await view.shows('2!');
    expect(errors).toEqual([]);
  });

  test.each([0, 100, 400])(
    'does so when it ends %i ms after its last text',
    async (ms) => {
      const view = show(begun, true);
      await view.shows('2');
      view.update(forgetful, true);
      await act(() => new Promise((done) => setTimeout(done, ms)));
      view.update(forgetful);
      await view.shows('2!');
      expect([...view.seen]).not.toContain('failed');
      expect(errors).toEqual([]);
    },
  );

  test('that is broken stays broken when the user goes on', async () => {
    const source = app(
      '<Button label="add" onClick={() => setN(n + 1)} />{n}',
      'const [n, setN] = useState(0)',
    );
    const view = show(source.slice(0, source.indexOf('</Stack>')), true);
    await view.shows('add0');
    view.update(source.replace('{n}', '{n}{missing}'));
    fireEvent.click(screen.getByText('add'));
    await view.shows('failed');
    await quiet();
    expect(view.container.textContent).toBe('failed');
    expect(errors).toHaveLength(1);
  });
});

describe('another source in the same place', () => {
  test('starts anew when it is another program', async () => {
    const view = show(counter);
    fireEvent.click(await screen.findByText('add'));
    await view.shows('n1add');
    view.update(
      app('<Text content={v.join()} />', 'const [v] = useState([1, 2])'),
    );
    await view.shows('1,2');
    expect(errors).toEqual([]);
  });

  test('works after a source that could not be drawn', async () => {
    const view = show('nonsense');
    await view.shows('failed');
    await waitFor(() => expect(errors).toHaveLength(1));
    view.update(counter);
    await view.shows('n0add');
    expect(errors).toHaveLength(1);
  });

  test('works after a Worker that could not start', async () => {
    const { createWorker } = props;
    props.createWorker = () => {
      throw new Error('offline');
    };
    const view = show(app('<Text content="one" />'));
    await view.shows('failed');
    await reports('sandbox offline');
    props.createWorker = createWorker;
    view.update(counter);
    await view.shows('n0add');
  });
});

describe('a component that crashes', () => {
  const fragile = app(
    `<Fragile broken={n === 1} /><Text content={'n' + n} /><Button label="add" onClick={() => setN(n + 1)} />`,
    'const [n, setN] = useState(0)',
  );

  test('is left out, and drawn again when it works', async () => {
    const view = show(fragile);
    await view.shows('wholen0add');
    fireEvent.click(screen.getByText('add'));
    await view.shows('n1add');
    fireEvent.click(screen.getByText('add'));
    await view.shows('wholen2add');
    await reports('render <Fragile> broken');
  });

  test('is reported once, and not before the reply is finished', async () => {
    const source = app(
      `<Fragile broken />${'<Text content="x" />'.repeat(5)}<Button label="add" onClick={() => setN(n + 1)} />`,
      'const [n, setN] = useState(0)',
    );
    const view = show(source.slice(0, 140), true);
    for (let end = 180; end < source.length; end += 40) {
      view.update(source.slice(0, end), true);
      await quiet();
    }
    expect(errors).toEqual([]);
    view.update(source);
    await view.shows('xxxxxadd');
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByText('add'));
      await quiet();
    }
    expect(errors).toEqual(['render <Fragile> broken']);
  });

  // The helper that repairs the component comes last.
  const start =
    "export default function App() { return <Stack><Fragile broken={typeof later !== 'function'} /><Text content={typeof later} /></Stack>; }\n";
  const whole = `${start}function later() { return 1; }`;

  test('in an earlier version only is not reported at the end', async () => {
    const view = show(start, true);
    await view.shows('undefined');
    view.update(whole);
    await view.shows('wholefunction');
    await quiet();
    expect(errors).toEqual([]);
  });

  test('is not reported while a drawing without it waits', async () => {
    const view = show(start, true);
    await view.shows('undefined');
    // Another UI on the page keeps it busy.
    pace(() => {
      const end = performance.now() + 100;
      while (performance.now() < end);
    }, 4);
    view.update(whole, true);
    await quiet();
    view.update(whole);
    await quiet();
    expect(errors).toEqual([]);
    await view.shows('wholefunction');
    expect(errors).toEqual([]);
  });
});

describe('a moving picture', () => {
  const moving = (each = 'setN((n) => n + 1)') =>
    app(
      `<svg viewBox="0 0 9 9"><circle id="c" cx={n} fill="url(#c)" /></svg><Text content="still" />
       <Button label="toggle" onClick={() => setRunning(!running)} />`,
      `const [n, setN] = useState(0); const [running, setRunning] = useState(false);
       useFrame((dt) => { ${each}; }, running)`,
    );
  const place = () =>
    Number(document.querySelector('circle')?.getAttribute('cx'));
  const toggle = async () => fireEvent.click(await screen.findByText('toggle'));

  test('moves while the program wants it to, and draws nothing else', async () => {
    show(moving());
    await toggle();
    await waitFor(() => expect(place()).toBeGreaterThan(5));
    await toggle();
    await quiet();
    const last = place();
    await quiet();
    expect(place()).toBe(last);
    expect(drawn).toEqual(['still']);
    expect(errors).toEqual([]);
    const calls = InPage.all[0]?.got.filter(
      (message) => message.type === 'call' && message.handler === 'frame',
    );
    expect(calls?.length).toBeGreaterThan(5);
  });

  test('waits for the end of the reply', async () => {
    const source = moving().replace('useState(false)', 'useState(true)');
    const view = show(source, true);
    await view.shows('stilltoggle');
    await quiet();
    expect(place()).toBe(0);
    view.update(source);
    await waitFor(() => expect(place()).toBeGreaterThan(5));
  });

  test('stops at an error, until the user does something', async () => {
    show(moving('setN((n) => n + 1); if (n % 3 === 2) null.x'));
    await toggle();
    await waitFor(() => expect(place()).toBe(3));
    await quiet();
    expect(place()).toBe(3);
    expect(errors).toHaveLength(1);
    await toggle();
    await toggle();
    await waitFor(() => expect(place()).toBe(6));
    await quiet();
    expect(errors).toHaveLength(2);
  });

  test('has ids that no other one on the page has', async () => {
    const source = moving();
    render(
      <>
        <IntelligentUI {...props} source={source} />
        <IntelligentUI {...props} source={source} />
      </>,
    );
    await waitFor(() =>
      expect(document.querySelectorAll('circle')).toHaveLength(2),
    );
    const [a, b] = document.querySelectorAll('circle');
    expect(a?.id).toMatch(/^ui\d+-c$/);
    expect(a?.id).not.toBe(b?.id);
    expect(a?.getAttribute('fill')).toBe(`url(#${a?.id})`);
    expect(b?.getAttribute('fill')).toBe(`url(#${b?.id})`);
  });
});

test('what is the same still counts when it is drawn again', async () => {
  props.kit = { ...kit, sizes: { Text: ({ content }) => Number(content) } };
  const view = show(
    app(
      `<Text content="6000" /><Text content="3000" />{n > 0 && <Text content={String(n * 2000)} />}
       <Button label="add" onClick={() => setN(n + 1)} />`,
      'const [n, setN] = useState(0)',
    ),
  );
  await view.shows('60003000add');
  fireEvent.click(screen.getByText('add'));
  await view.shows('60003000');
  await reports('render <Text> There is too much to draw');
});

test('what is too much is left out from the end', async () => {
  props.kit = { ...kit, sizes: { Text: ({ content }) => Number(content) } };
  const view = show(
    app(
      '<Text content="6000" /><Stack><Text content="3900" /></Stack><Text content="3000" /><Text content="1" /><Fragile />',
    ),
  );
  await view.shows('60003900');
  await reports('render <Text> There is too much to draw');
});

describe('inside the page', () => {
  test('works in StrictMode', async () => {
    render(<IntelligentUI {...props} source={counter} />, {
      wrapper: StrictMode,
    });
    fireEvent.click(await screen.findByText('add'));
    await screen.findByText('n1');
    expect(asks).toEqual(['q0']);
    expect(errors).toEqual([]);
    expect(InPage.all.filter((worker) => !worker.ended)).toHaveLength(1);
  });

  test('starts anew with another kit', async () => {
    const view = show(counter);
    fireEvent.click(await screen.findByText('add'));
    await view.shows('n1add');
    props.kit = { ...kit };
    view.update(counter);
    await view.shows('n0add');
    expect(InPage.all.map((worker) => worker.ended)).toEqual([true, false]);
  });

  test('ends its Worker when it leaves', async () => {
    const view = show(counter);
    fireEvent.click(await screen.findByText('add'));
    view.unmount();
    await quiet();
    expect(InPage.all.map((worker) => worker.ended)).toEqual([true]);
    expect(asks).toEqual([]);
    expect(errors).toEqual([]);
  });

  // Data with a `then` looks like a promise to React, which would wait for it
  // and hide everything up to the next `Suspense`.
  test('data can not suspend, crash or call anything', async () => {
    const jsx = [
      '{ then: () => {} }',
      '{ then: () => ask("x"), toJSON: () => ask("x") }',
      '{ $el: "x", d: { $el: null } }',
      '{ $el: { t: "Text", k: "0", c: 5 } }',
      '{ $fn: "0@onClick" }',
      '[{ $$typeof: Symbol.for("react.element"), type: "script" }]',
    ].map((value) => `<Text content={${value}} />`);
    render(
      <Suspense fallback="the page is gone">
        <p>page</p>
        <IntelligentUI {...props} source={app(`${jsx.join('')}<b>end</b>`)} />
      </Suspense>,
    );
    await screen.findByText('end');
    await quiet();
    expect(screen.getByText('page')).toBeTruthy();
    expect(screen.queryByText('the page is gone')).toBeNull();
    expect(InPage.all[0]?.got.map(({ type }) => type)).toEqual(['load']);
    expect(asks).toEqual([]);
  });

  test('an element is drawn in rows, and is only text elsewhere', async () => {
    const element = '<b>bold <i>and more</i><br />end</b>';
    const { container } = render(
      <IntelligentUI
        {...props}
        source={app(
          `<Text content={${element}} /><Button label={['a', ${element}]} />` +
            `<Text content="x">one<b>two</b></Text><List rows={[{ id: 1, text: ${element} }]} />`,
        )}
      />,
    );
    await screen.findByText('and more');
    expect(container.querySelector('span')?.textContent).toBe(
      'bold and more\nend',
    );
    expect(container.querySelectorAll('span b, button b')).toHaveLength(0);
    expect(container.querySelectorAll('p b')).toHaveLength(1);
  });

  test('the text of an element is what its components say', async () => {
    const texts = {
      '<Text content="a" />': 'a',
      '<>one <Text content="a" /><Text content={1} /> two</>': 'one a 1 two',
      '<Card><Button label="go" />now</Card>': 'gonow',
      '<ul><li>a</li><li><b>b</b> c</li></ul>': 'a\nb c',
      '<><p>a</p>b<p>c</p></>': 'a\nb\nc',
      '<Text content={<Text content="a" />} />': 'a',
      '<Input label="name" value="me" />': 'name me',
      '<List rows={[{ id: 1, text: 2 }]} />': '',
    };
    const { container } = render(
      <IntelligentUI
        {...props}
        source={app(
          Object.keys(texts)
            .map((jsx) => `<Text content={${jsx}} /><Text>${jsx}</Text>`)
            .join(''),
        )}
      />,
    );
    await waitFor(() => expect(container.querySelector('span')).toBeTruthy());
    const shown = [...container.querySelectorAll('span')].map(
      ({ textContent }) => textContent,
    );
    expect(shown.filter((_, i) => i % 2 === 0)).toEqual(Object.values(texts));
  });

  test('one click runs one action, the innermost', async () => {
    render(
      <IntelligentUI
        {...props}
        source={app(
          `<Card onClick={() => ask('outer')}><Card onClick={() => ask('middle')}>` +
            `<Button label="press" onClick={() => ask('inner')} /></Card></Card>`,
        )}
      />,
    );
    const button = await screen.findByText('press');
    fireEvent.click(button);
    await quiet();
    fireEvent.click(button);
    await quiet();
    expect(asks).toEqual(['inner', 'inner']);
  });
});
