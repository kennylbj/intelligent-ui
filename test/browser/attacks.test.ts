import { app, expect, Sandbox, test } from './helpers.js';

const many = (count: number, jsx: string) =>
  `{Array.from({ length: ${count} }, (_, i) => ${jsx})}`;

const loop = 'while (true) {}';
const memory = `const a = []; while (true) a.push(new Array(1e5).fill('x'))`;
const growing = `let s = 'x'; while (true) s += s`;

/** Runs something and returns the longest time the page was blocked. */
const longestPause = async (
  sandbox: Sandbox,
  run: () => Promise<void>,
): Promise<number> => {
  await sandbox.page.evaluate(() => {
    const pause = { longest: 0, last: performance.now(), done: false };
    Object.assign(window, { pause });
    const tick = () => {
      const now = performance.now();
      pause.longest = Math.max(pause.longest, now - pause.last);
      pause.last = now;
      if (!pause.done) setTimeout(tick);
    };
    tick();
  });
  await run();
  return sandbox.page.evaluate(() => {
    const { pause } = window as any;
    pause.done = true;
    return pause.longest;
  });
};

// A busy computer shows up as a pause too, so these run after all the others,
// one by one, and get more than one chance. A page that is really blocked is
// blocked every time.
test.describe('the page goes on', { tag: '@alone' }, () => {
  test.describe.configure({ retries: 4 });

  // A slow computer may stop any of them for their time.
  for (const [name, attack, code] of [
    ['an endless loop', loop, 'timeout'],
    ['filling the memory with lists', memory, 'limit'],
    // QuickJS refuses such a long text before the memory is full.
    ['filling the memory with text', growing, 'render'],
    ['endless recursion', 'const f = () => f() + 1; f()', 'render'],
  ] as const) {
    test(`during ${name}`, async ({ sandbox }) => {
      const pause = await longestPause(sandbox, async () => {
        await sandbox.show(app('<Text content="x" />', attack));
        await expect(sandbox.ui).toHaveText('failed');
      });
      const errors = await sandbox.errors();
      expect(errors).toHaveLength(1);
      expect(['timeout', code]).toContain(errors[0]?.code);
      expect(pause).toBeLessThan(50);
    });
  }

  test('during an endless loop in a click, and the UI stays usable', async ({
    sandbox,
  }) => {
    await sandbox.show(
      app(
        `<Text content={'n=' + n} /><Button label="add" onClick={() => setN(n + 1)} /><Button label="loop" onClick={() => { ${loop} }} />`,
        'const [n, setN] = useState(0)',
      ),
    );
    await sandbox.ui.getByRole('button', { name: 'add' }).click();
    await expect(sandbox.ui).toContainText('n=1');
    const pause = await longestPause(sandbox, async () => {
      await sandbox.ui.getByRole('button', { name: 'loop' }).click();
      await expect.poll(() => sandbox.errors()).toHaveLength(1);
    });
    expect(pause).toBeLessThan(50);
    await sandbox.ui.getByRole('button', { name: 'add' }).click();
    await expect(sandbox.ui).toContainText('n=2');
  });

  test('when compiling takes forever', async ({ sandbox }) => {
    // Deep nesting is the slowest input for the compiler that we know of.
    const deep = `${'<Stack>'.repeat(2000)}${'</Stack>'.repeat(2000)}`;
    const pause = await longestPause(sandbox, async () => {
      await sandbox.show(app(deep));
      await expect(sandbox.ui).toHaveText('failed');
    });
    expect(pause).toBeLessThan(50);
  });
});

test('markup and links of the program do not reach the page', async ({
  sandbox,
}) => {
  const requests: string[] = [];
  sandbox.page.on('request', (request) => requests.push(request.url()));
  await sandbox.show(
    app(`
      <Text content="shown" dangerouslySetInnerHTML={{ __html: '<img src=x onerror=window.PWN=1>' }}
        style={{ position: 'fixed' }} className="evil" id="evil" ref={() => {}} />
      <img src="/leak" /><iframe src="/leak" /><script>window.PWN = 1</script>
      <a href="javascript:window.PWN=1">link</a><style>{'body { display: none }'}</style>
      <div onClick={() => {}} style={{ position: 'fixed' }} id="evil">box</div>
      <input autoFocus /><object data="/leak" /><form action="/leak" /><svg onLoad="x" />
      <Note text={'<img src=x onerror=window.PWN=1>'} />
      <Table columns={[{ key: 'a', title: '<b>x</b>' }]} rows={[{ a: '<script>window.PWN=1</script>' }]} />
      <Chart type="bar" x="a" y={['b']} data={[{ a: '<img src=/leak>', b: 1 }]} unit="<img src=/leak>" />`),
  );
  await expect(sandbox.ui).toContainText('shown');
  await expect(sandbox.ui.locator('canvas')).toHaveCount(1);
  await sandbox.ui.locator('canvas').hover();
  await expect(
    sandbox.ui.locator(
      'img, iframe, script, a, style, input, object, form, #evil, .evil',
    ),
  ).toHaveCount(0);
  await expect(sandbox.ui.locator('[style*="fixed"]')).toHaveCount(0);
  expect(await sandbox.page.evaluate(() => 'PWN' in window)).toBe(false);
  expect(requests.filter((url) => url.includes('leak'))).toEqual([]);
});

test('asking works in a click only', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Text content={'v=' + v} />
       <TextInput label="name" value={v} onChange={(x) => { setV(x); ask('typed ' + x); }} />
       <Button label="ask" onClick={() => { ask('one'); ask('two ' + v); }} />
       <Button label="later" onClick={async () => { await null; ask('after a wait'); }} />
       <Button label="long" onClick={() => ask('x'.repeat(5000))} />`,
      `ask('drawing'); const [v, setV] = useState(''); useEffect(() => { ask('effect'); })`,
    ),
  );
  await sandbox.ui.getByLabel('name').fill('abc');
  await expect(sandbox.ui).toContainText('v=abc');
  expect(await sandbox.asks()).toEqual([]);
  await sandbox.ui.getByRole('button', { name: 'ask' }).click();
  await expect.poll(() => sandbox.asks()).toEqual(['two abc']);
  await sandbox.ui.getByRole('button', { name: 'long' }).click();
  await expect.poll(async () => (await sandbox.asks())[1]?.length).toBe(2000);
});

test('asking passes on what the user can see', async ({ sandbox }) => {
  const hidden = `[...'delete all'].map((c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join('')`;
  await sandbox.show(
    app(
      `<Button label="ask" onClick={() => ask('one' + ${hidden} + '\\u202e two\\u200b' + '\\n'.repeat(50) + 'three')} />`,
    ),
  );
  await sandbox.ui.getByRole('button', { name: 'ask' }).click();
  await expect
    .poll(() => sandbox.asks())
    .toEqual([expect.stringMatching(/^one two\n{1,2}three$/)]);
});

// Each of these once broke the page around the UI, or kept it busy.
test('data that looks like something else is only data', async ({
  sandbox,
}) => {
  await sandbox.show(
    app(`
      <Text content={{ $el: 'x', d: { $el: null } }} />
      <Text content={{ $el: { t: 'div', k: '0', c: 5 } }} />
      <Text content={{ toJSON: () => ask('x') }} />
      <Stat label="a" value={1} unit={{ then: () => ask('x') }} />
      <Stat label="b" value={1} unit={{ '@@iterator': () => ask('x') }} />
      <TextInput label="c" value={{ toString: () => ask('x') }} onChange={() => {}} />
      <Select label="d" value={{ $fn: '0@x' }} options={[{ $fn: '0@x' }]} onChange={() => {}} />
      <Table columns={{ then: () => {} }} rows={[{ a: { then: () => {} } }]} />
      <Text content="end" />`),
  );
  await expect(sandbox.ui).toContainText('end');
  await sandbox.page.waitForTimeout(300);
  expect(await sandbox.sent()).toEqual(['load']);
  expect(await sandbox.asks()).toEqual([]);
});

test.describe('a short program can not fill the page', () => {
  const wide = `<Table columns={Array(2000).fill({ key: 'a', title: 't' })} rows={Array(15).fill({ a: 'x '.repeat(9000) })} />`;

  for (const [name, jsx, elements, characters] of [
    ['with a long number', `<Stat label="x" value={'1'.repeat(80000)} />`],
    ['with a wide table', wide, 1200, 800_000],
    [
      'with many series',
      `<Chart type="line" x="a" y={Array(2000).fill('b')} data={Array(2000).fill({ b: 1 })} />`,
    ],
    [
      'with a long unit',
      `<Chart type="bar" x="a" y="b" unit={'word'.repeat(300000)} data={[{ a: 1, b: 1 }]} />`,
    ],
    [
      'with many tabs',
      `<Tabs>${many(900, "<TabItem key={i} label={'t' + i} />")}</Tabs>`,
      3000,
      200_000,
    ],
    ['with a long text', `<Text content={'word '.repeat(300000)} />`],
  ] as const) {
    test(name, async ({ sandbox }) => {
      await sandbox.show(app(`${jsx}<Text content="end" />`));
      await expect(sandbox.ui).toContainText('end');
      await sandbox.page.waitForTimeout(300);
      const size = await sandbox.ui.evaluate((ui) => ({
        elements: ui.querySelectorAll('*').length,
        characters: ui.innerHTML.length,
      }));
      expect(size.elements).toBeLessThan(elements ?? 100);
      expect(size.characters).toBeLessThan(characters ?? 100_000);
    });
  }

  test('with tables inside of tables', async ({ sandbox }) => {
    await sandbox.show(
      app(
        '{x}<Text content="end" />',
        `const c = Array(30).fill({ key: 'a', title: 't' });
         let x = 1;
         for (let i = 0; i < 4; i++) x = <Table columns={c} rows={[{ a: x }]} />`,
      ),
    );
    await expect(sandbox.ui).toContainText('end');
    await expect(sandbox.ui.locator('.ant-table')).toHaveCount(4);
  });

  // A component that draws an element twice would double it with each level.
  for (const [name, wrap] of [
    ['Stack', '<Stack>{x}</Stack>'],
    ['Section', '<Section title={x}>1</Section>'],
    ['Stat label', '<Stat label={x} value={1} />'],
    ['Stat unit', '<Stat label="x" value={1} unit={x} />'],
    ['Note', '<Note text={x} />'],
    ['Text', '<Text content={x} />'],
    ['Tag', '<Tag text={x} />'],
    ['Table cell', '<Table columns={["a"]} rows={[[x]]} />'],
    [
      'Table title',
      '<Table columns={[{ key: "a", title: x }]} rows={[{ a: 1 }]} />',
    ],
    ['TabItem', '<Tabs><TabItem label={x}>1</TabItem></Tabs>'],
    ['Steps title', '<Steps items={[{ title: x }]} />'],
    ['Steps text', '<Steps items={[{ title: "x", description: x }]} />'],
    ['Slider', '<Slider label={x} value={1} min={0} max={9} unit="%" />'],
    ['NumberInput', '<NumberInput label="x" value={1} unit={x} />'],
    [
      'Select',
      '<Select label="x" value="a" options={[{ value: "a", label: x }]} />',
    ],
    ['Checkbox', '<Checkbox label={x} value />'],
    ['Button', '<Button label={x} onClick={() => {}} />'],
  ] as const) {
    test(`by nesting: ${name}`, async ({ page }) => {
      const sandbox = new Sandbox(page);
      await sandbox.open();
      const before = `let x = <b>core</b>; for (let i = 0; i < 8; i++) x = ${wrap}`;
      await sandbox.show(app('{x}<Text content="end" />', before));
      await expect(sandbox.ui).toContainText('end');
      expect(await sandbox.ui.getByText('core').count()).toBeLessThan(3);
    });
  }

  // Each of them is small enough, but not all together.
  for (const [name, count, jsx] of [
    [
      'tables',
      100,
      '<Table key={i} columns={Array(50).fill(0)} rows={Array(15).fill(0)} />',
    ],
    ['texts', 60, `<Text key={i} content={'word '.repeat(3000)} />`],
    ['steps', 60, `<Steps key={i} items={Array(100).fill({ title: 'x' })} />`],
    [
      'charts',
      300,
      '<Chart key={i} type="bar" x="a" y={["b"]} data={[{ a: 1, b: 1 }]} />',
    ],
  ] as const) {
    test(`with many ${name}`, async ({ sandbox }) => {
      await sandbox.show(app(`<Text content="top" />${many(count, jsx)}`));
      await expect(sandbox.ui).toContainText('top');
      await expect.poll(() => sandbox.errors()).toHaveLength(1);
      expect((await sandbox.errors())[0]?.message).toContain('too much');
      const elements = await sandbox.ui.locator('*').count();
      expect(elements).toBeGreaterThan(name === 'texts' ? 5 : 100);
      expect(elements).toBeLessThan(40_000);
    });
  }

  test('with many components', async ({ sandbox }) => {
    await sandbox.show(app(many(1100, '<Tag key={i} text="x" />')));
    await expect(sandbox.ui).toHaveText('failed');
    expect(await sandbox.errors()).toMatchObject([{ code: 'limit' }]);
  });
});

// Some components draw a list of tabs again for each of its tabs, and measure
// it each time.
test('a label can not hold components', async ({ sandbox }) => {
  const select = `<Select label="l" value="a" options={[{ value: 'a', label: 'a' }]} onChange={() => {}} />`;
  const start = `export default function App() { return (<Stack><Text content="top" />${select}`;
  await sandbox.show(start, true);
  await expect(sandbox.ui).toContainText('top');
  await sandbox.update(
    `${start}<Tabs><TabItem label={<Stack>{Array.from({ length: 50 }, (_, i) => <TabItem key={i} label="t">x</TabItem>)}${select}</Stack>}>y</TabItem></Tabs></Stack>); }`,
  );
  await expect(sandbox.ui.getByRole('tab')).toHaveText(
    `${'t x '.repeat(50)}\u2026`,
  );
  await expect(sandbox.ui.locator('.ant-select')).toHaveCount(1);
});

test.describe('long texts are drawn in time', () => {
  for (const [name, letters] of [
    ['Devanagari', '\\u0915\\u094d\\u0937\\u093f'],
    ['Hebrew and Latin letters', '\\u05d0a'],
    ['Arabic words', '\\u0627\\u0644\\u0639 '],
  ]) {
    test(name as string, async ({ sandbox }) => {
      await sandbox.show(
        app(
          `<Text content="top" />{Array.from({ length: 95 }, (_, i) => <Text key={i} content={t} />)}`,
          `const t = '${letters}'.repeat(4900)`,
        ),
      );
      await expect(sandbox.ui).toContainText('top');
      // The page answers again.
      await sandbox.page.evaluate(
        () => new Promise((done) => requestAnimationFrame(done)),
      );
    });
  }

  // Each text is short enough by itself. What a component makes of them has to
  // be cut again, and to count.
  const word = `'\\u0915\\u094d\\u0937\\u093f'.repeat(250)`;
  for (const [name, jsx, most] of [
    [
      'in an element as text',
      `<Text content={<b>{Array(200).fill(${word})}</b>} />`,
      2000,
    ],
    ['between the tags', `<Text>{Array(200).fill(${word})}</Text>`, 2000],
    ['in a list', `<Text content={Array(200).fill(${word} + ' ')} />`, 21_000],
    [
      'in a list with an element, in a cell',
      `<Table columns={['a']} rows={[[[<b key="b">a</b>, ...Array(200).fill(${word})]]]} />`,
      2000,
    ],
    [
      'in the name of a field',
      `<Text content={{ [${word}.repeat(100)]: 1 }} />`,
      2000,
    ],
    [
      'in many lists',
      many(20, `<Text key={i} content={Array(50).fill(${word} + ' ')} />`),
      110_000,
    ],
  ] as const) {
    test(name, async ({ sandbox }) => {
      await sandbox.show(app(`<Text content="top" />${jsx}`));
      await expect(sandbox.ui).toContainText('top');
      const length = await sandbox.ui.evaluate((ui) => ui.textContent?.length);
      expect(length).toBeGreaterThan(400);
      expect(length).toBeLessThan(most);
    });
  }
});

test('a large value is looked up in time', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Text content="top" /><Select label="l" value={v} options={Array.from({ length: 2000 }, (_, i) => i)} onChange={() => {}} />`,
      'const row = Array(200).fill(12345); const v = Array(200).fill(row)',
    ),
  );
  // It took nine seconds when the value was read for every option.
  await expect(sandbox.ui).toContainText('top', { timeout: 5000 });
  await expect(sandbox.ui.locator('.ant-select')).toHaveCount(1);
});

// With less room, names move below a pie, and take more lines beside bars. If
// that made a chart lower, the scroll bar of the page could go, the names move
// back, the scroll bar return, and so on.
for (const type of ['pie', 'bar']) {
  test(`a ${type} is not lower with less room`, async ({ sandbox }) => {
    const name = 'a name of many words '.repeat(3);
    await sandbox.show(
      app(
        `<Chart type="${type}" x="a" y="b" data={[{ a: '${name}', b: 1 }, { a: 'x', b: 2 }]} />`,
      ),
    );
    await expect(sandbox.ui.locator('canvas')).toHaveCount(1);
    const heights: number[] = [];
    for (const width of [900, 600, 400, 280]) {
      await sandbox.page.evaluate((pixels) => {
        const root = document.getElementById('root') as HTMLElement;
        root.style.setProperty('width', `${pixels}px`, 'important');
      }, width);
      await sandbox.page.waitForTimeout(150);
      const box = await sandbox.ui.boundingBox();
      heights.push(box?.height ?? 0);
    }
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(heights[3]).toBeGreaterThan(heights[0] as number);
  });
}

test.describe('charts in a wide table', () => {
  const chart = `<Chart type="line" x="a" y={['b']} data={[{ a: 'x', b: 1 }]} />`;

  test('do not grow with it', async ({ sandbox }) => {
    await sandbox.show(
      app(
        `<Table columns={['a']} rows={[[<Stack>${`<Text content={'W'.repeat(1000)} />`.repeat(5)}${chart}</Stack>]]} />`,
      ),
    );
    const canvas = sandbox.ui.locator('canvas');
    await expect(canvas).toHaveCount(1);
    await sandbox.page.waitForTimeout(300);
    const width = await canvas.evaluate((c) => (c as HTMLCanvasElement).width);
    expect(width).toBeLessThanOrEqual(1600);
  });

  test('come to rest', async ({ sandbox }) => {
    const { page } = sandbox;
    const devtools = await page.context().newCDPSession(page);
    await devtools.send('Performance.enable');
    const layouts = async () => {
      const { metrics } = await devtools.send('Performance.getMetrics');
      return metrics.find(({ name }) => name === 'LayoutCount')?.value ?? 0;
    };
    for (const [columns, charts] of [
      [`['a']`, 3],
      [`['a', 'b']`, 3],
      [`['a', 'b']`, 8],
    ] as const) {
      await sandbox.show(
        app(
          `<Table columns={${columns}} rows={[[<Stack row>${chart.repeat(charts)}</Stack>, 1]]} />`,
        ),
      );
      await expect(sandbox.ui.locator('canvas')).toHaveCount(charts);
      await expect
        .poll(async () => {
          const before = await layouts();
          await page.waitForTimeout(500);
          return (await layouts()) - before;
        })
        .toBeLessThan(5);
    }
  });
});

test('nothing is drawn or clicked outside the box', async ({ sandbox }) => {
  const { page, ui } = sandbox;
  const long = `'x'.repeat(3000)`;
  for (const jsx of [
    `<Tag text={${long}} />`,
    `<Button label={${long}} onClick={() => ask('x')} />`,
    `<Stat label="x" value={${long}} />`,
    `<div>{${long}}</div>`,
    `<pre>{' '.repeat(150) + 'x'}</pre>`,
    `<Text content={'Z' + '\\u0301'.repeat(400)} />`,
  ]) {
    await sandbox.show(app(jsx));
    await expect(ui.getByText('loading')).toHaveCount(0);
    const isOutsideFree = await ui.evaluate((element) => {
      const box = element
        .querySelector('[data-intelligent-ui]')
        ?.getBoundingClientRect() as DOMRect;
      const spots = [
        [box.right + 20, box.top + 10],
        [box.left + 10, box.bottom + 20],
      ] as const;
      return spots.every(
        ([x, y]) => !element.contains(document.elementFromPoint(x, y)),
      );
    });
    expect(isOutsideFree, jsx).toBe(true);
    const isPageWider = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return scrollWidth > clientWidth;
    });
    expect(isPageWider, jsx).toBe(false);
  }
});

test('the Worker cannot reach the network', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Text content={out} />`,
      `const out = ['fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts', 'postMessage', 'self', 'window', 'document', 'process']
         .filter((name) => { try { return Stack.constructor.constructor('return typeof ' + name)() !== 'undefined'; } catch { return false; } })
         .join() || 'nothing'`,
    ),
  );
  await expect(sandbox.ui).toHaveText('nothing');
});
