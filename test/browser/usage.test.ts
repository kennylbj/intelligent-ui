import { app, expect, type Sandbox, test } from './helpers.js';

const echo = (value = '', change = 'setV(x)') =>
  app(
    `<TextInput label="name" value={v} onChange={(x) => ${change}} /><Text content={'v=' + v} />`,
    `const [v, setV] = useState(${JSON.stringify(value)})`,
  );

const focusAt = async (sandbox: Sandbox, position: number) => {
  const input = sandbox.ui.getByLabel('name');
  await input.click();
  await sandbox.page.keyboard.press('Home');
  for (let i = 0; i < position; i++) {
    await sandbox.page.keyboard.press('ArrowRight');
  }
  return input;
};

test.describe('typing', () => {
  test('in the middle of a text keeps every letter and the cursor', async ({
    sandbox,
  }) => {
    await sandbox.show(echo('left right'));
    const input = await focusAt(sandbox, 5);
    await sandbox.page.keyboard.type('and quickly typed ');
    await expect(input).toHaveValue('left and quickly typed right');
    await expect(sandbox.ui).toContainText('v=left and quickly typed right');
  });

  test('lets the program change what was typed', async ({ sandbox }) => {
    await sandbox.show(echo('', 'setV(x.toUpperCase().slice(0, 4))'));
    const input = await focusAt(sandbox, 0);
    await sandbox.page.keyboard.type('abcdef', { delay: 30 });
    await expect(input).toHaveValue('ABCD');
  });

  test('with an input method', async ({ sandbox }) => {
    const { page } = sandbox;
    await sandbox.show(echo('left right', 'setV(x.toUpperCase())'));
    const input = await focusAt(sandbox, 5);
    const keyboard = await page.context().newCDPSession(page);
    for (const text of ['n', 'ni', 'ni h', 'ni hao']) {
      await keyboard.send('Input.imeSetComposition', {
        text,
        selectionStart: text.length,
        selectionEnd: text.length,
      });
      await page.waitForTimeout(40);
      // The word being composed is never touched.
      await expect(input).toHaveValue(new RegExp(`${text}right$`));
    }
    await keyboard.send('Input.insertText', { text: '\u4f60\u597d' });
    await expect(input).toHaveValue('LEFT \u4f60\u597dRIGHT');
    await expect(sandbox.ui).toContainText('v=LEFT \u4f60\u597dRIGHT');
  });

  test('a number field can be emptied', async ({ sandbox }) => {
    await sandbox.show(
      app(
        `<NumberInput label="count" value={n} onChange={setN} /><Text content={'n=' + n * 2} />`,
        'const [n, setN] = useState(12)',
      ),
    );
    const input = sandbox.ui.getByLabel('count');
    await input.press('End');
    await input.press('Backspace');
    await input.press('Backspace');
    await expect(sandbox.ui).toContainText('n=0');
    await expect(input).toHaveValue('');
    await input.pressSequentially('305');
    await expect(sandbox.ui).toContainText('n=610');
    await expect(input).toHaveValue('305');
    await input.fill('');
    await input.blur();
    await expect(input).toHaveValue('0');
  });

  test('a number field groups its digits and keeps the cursor', async ({
    sandbox,
  }) => {
    const { ui, page } = sandbox;
    await sandbox.show(
      app(
        `<NumberInput label="price" step={0.01} value={n} onChange={(x) => setN(Math.min(x, 999999))} /><Text content={'n=' + n} />`,
        'const [n, setN] = useState(1234.5)',
      ),
    );
    const input = ui.getByLabel('price');
    await expect(input).toHaveValue('1,234.50');
    await input.press('Home');
    await input.press('ArrowRight');
    await page.keyboard.type('98', { delay: 30 });
    await expect(ui).toContainText('n=198234.5');
    await input.press('End');
    await page.keyboard.type('7', { delay: 30 });
    await expect(ui).toContainText('n=198234.507');
    await input.blur();
    await expect(input).toHaveValue('198,234.507');

    // A point at the end stays while the user goes on.
    await input.fill('');
    await page.keyboard.type('12.', { delay: 30 });
    await page.waitForTimeout(50);
    await expect(input).toHaveValue('12.');
    await page.keyboard.type('05', { delay: 30 });
    await expect(ui).toContainText('n=12.05');

    // The program has the last word.
    await input.fill('');
    await page.keyboard.type('12345678', { delay: 30 });
    await expect(ui).toContainText('n=999999');
    await input.blur();
    await expect(input).toHaveValue('999,999.00');
  });

  test('a year has no comma', async ({ sandbox }) => {
    const { ui } = sandbox;
    await sandbox.show(
      app(
        `<NumberInput label="Start year" value={1850} />
         <NumberInput label="since" value={2020} />
         <Slider label="until" min={2000} max={2050} value={2030} />
         <Slider label="price" min={0} max={5000} value={2030} unit="kg" />`,
      ),
    );
    await expect(ui.getByLabel('Start year')).toHaveValue('1850');
    await expect(ui.getByLabel('since')).toHaveValue('2020');
    await expect(ui.getByRole('slider', { name: 'until 2030' })).toBeAttached();
    await expect(
      ui.getByRole('slider', { name: 'price 2,030kg' }),
    ).toBeAttached();
  });

  test('an emptied number field stays within its limits', async ({
    sandbox,
  }) => {
    await sandbox.show(
      app(
        `<NumberInput label="count" min={5} value={n} onChange={setN} /><Text content={'n=' + 100 / n} />`,
        'const [n, setN] = useState(10)',
      ),
    );
    const input = sandbox.ui.getByLabel('count');
    await input.fill('');
    await expect(sandbox.ui).toContainText('n=20');
    await input.blur();
    await expect(input).toHaveValue('5');

    await sandbox.show(
      app(
        '<NumberInput label="count" max={-3} value={n} onChange={setN} />',
        'const [n, setN] = useState(-10)',
      ),
    );
    await input.fill('');
    await input.blur();
    await expect(input).toHaveValue('-3');
  });
});

test('a dragged slider ends at its last value', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Slider label="rate" min={0} max={100} value={n} onChange={setN} /><Text content={'n=' + n} />`,
      'const [n, setN] = useState(10)',
    ),
  );
  const track = await sandbox.ui.locator('.ant-slider').boundingBox();
  if (!track) throw new Error('No slider');
  const { mouse } = sandbox.page;
  const y = track.y + track.height / 2;
  await mouse.move(track.x + track.width * 0.1, y);
  await mouse.down();
  await mouse.move(track.x + track.width * 0.75, y, { steps: 40 });
  await expect(sandbox.ui).toContainText('n=75');
  await mouse.up();
  await expect(sandbox.ui).toContainText('n=75');
});

test('a slider stays in its place at both ends', async ({ sandbox }) => {
  await sandbox.show(
    app(
      '<Slider label="a" min={0} max={9} value={0} /><Slider label="b" min={0} max={9} value={9} />',
    ),
  );
  const { ui, page } = sandbox;
  const handles = ui.getByRole('slider');
  await expect(handles).toHaveCount(2);
  await page.addStyleTag({ content: '#ui { overflow-x: auto }' });
  // It grows under the pointer.
  await handles.last().hover();
  await page.waitForTimeout(300);
  expect(await ui.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
});

test('every input reports its value', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Select label="city" value={s.city} options={[{ value: 'a', label: 'Aa' }, { value: 'b', label: 'Bb' }]} onChange={set('city')} />
       <Switch label="on" value={s.on} onChange={set('on')} />
       <Checkbox label="ok" value={s.ok} onChange={set('ok')} />
       <Tabs value={s.tab} onChange={set('tab')}>
         <TabItem label="First"><Text content="one" /></TabItem>
         <TabItem label="Second"><Text content="two" /></TabItem>
       </Tabs>
       <p>{JSON.stringify(s)}</p>`,
      `const [s, setS] = useState({ city: 'a', on: false, ok: false, tab: 'First' });
       const set = (key) => (value) => setS((now) => ({ ...now, [key]: value }))`,
    ),
  );
  const { ui, page } = sandbox;
  await ui.getByLabel('city').click();
  await page.getByTitle('Bb').click();
  await ui.getByLabel('on').click();
  await ui.getByLabel('ok').click();
  await expect(ui.getByText('two')).toBeHidden();
  await ui.getByRole('tab', { name: 'Second' }).click();
  await expect(ui.getByText('two')).toBeVisible();
  await expect(ui.getByText('one')).toBeHidden();
  await expect(ui.locator('p')).toHaveText(
    '{"city":"b","on":true,"ok":true,"tab":"Second"}',
  );
});

test.describe('a list of choices', () => {
  const list = (options: string, value = "'a'") =>
    app(
      `<Select label="size" value={v} options={${options}} onChange={setV} /><p>{JSON.stringify(v)}</p>`,
      `const [v, setV] = useState(${value})`,
    );
  const FEW =
    "[{ value: 'a', label: 'Small' }, { value: 'b', label: 'Large' }]";

  test('is all in view if it is short, and works with the keyboard', async ({
    sandbox,
  }) => {
    const { ui } = sandbox;
    await sandbox.show(list(FEW));
    const group = ui.getByRole('radiogroup', { name: 'size' });
    await expect(group.getByRole('radio')).toHaveCount(2);
    await group.getByRole('radio', { name: 'Small' }).focus();
    await sandbox.page.keyboard.press('ArrowRight');
    await expect(ui.locator('p')).toHaveText('"b"');
    await group.getByText('Small').click();
    await expect(ui.locator('p')).toHaveText('"a"');
  });

  test('has nothing chosen as long as the program has no value', async ({
    sandbox,
  }) => {
    const { ui } = sandbox;
    await sandbox.show(list(FEW, "''"));
    await expect(ui.getByRole('radio')).toHaveCount(2);
    await expect(ui.getByRole('radio', { checked: true })).toHaveCount(0);
    await ui.getByText('Small').click();
    await expect(ui.getByRole('radio', { checked: true })).toHaveCount(1);
  });

  for (const [what, options, value] of [
    ['a value that is not in it', FEW, "'c'"],
    ['the same value twice', "['a', 'a']", "'a'"],
    ['long texts', `['a', '${'long '.repeat(12)}']`, "'a'"],
    ['many choices', "['a', 'b', 'c', 'd', 'e', 'f']", "'a'"],
    ['a single choice', "['a']", "'a'"],
  ] as const) {
    test(`opens with ${what}`, async ({ sandbox }) => {
      await sandbox.show(list(options, value));
      await expect(sandbox.ui.getByRole('combobox')).toHaveCount(1);
      await expect(sandbox.ui.getByRole('radio')).toHaveCount(0);
    });
  }

  test('changes its form with its options', async ({ sandbox }) => {
    const { ui, page } = sandbox;
    await sandbox.show(
      list("v === 'b' ? ['a', 'b', 'c', 'd', 'e', 'f'] : ['a', 'b']"),
    );
    await ui.getByText('b', { exact: true }).click();
    await expect(ui.getByRole('combobox')).toHaveCount(1);
    await ui.getByRole('combobox').click();
    await page.getByTitle('a', { exact: true }).click();
    await expect(ui.getByRole('radio', { name: 'a' })).toBeChecked();
    await expect(ui.locator('p')).toHaveText('"a"');
  });
});

test('a table groups amounts, but neither years nor codes', async ({
  sandbox,
}) => {
  await sandbox.show(
    app(
      `<Table
        columns={[{ key: 'name', title: 'Name' }, { key: 'orderId', title: 'Order' }, { key: 'year', title: 'Since' }, { key: 'sum', title: 'Sum' }, { key: 'note', title: 'Note' }]}
        rows={[{ name: 'A', orderId: 10001, year: 2023, sum: 1234567.891, note: 'x' }, { name: 'B', orderId: 10002, year: 2024, sum: -9000, note: 5 }]}
      />`,
    ),
  );
  const cells = sandbox.ui.locator('tbody tr:not([aria-hidden]) td');
  await expect(cells).toHaveText([
    ...['A', '10001', '2023', '1,234,567.891', 'x'],
    ...['B', '10002', '2024', '-9,000', '5'],
  ]);
  const sides = await cells.evaluateAll((all) =>
    all.slice(0, 5).map((cell) => getComputedStyle(cell).textAlign),
  );
  expect(sides).toEqual(['start', 'right', 'right', 'right', 'start']);
});

test('progress says how much of what', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Progress label="Done" value={42} />
       <Progress label="Budget" value={1240} max={1600} unit="kg" />
       <Progress label="Tasks" value={3} max={6} />
       <Progress label="Load" value={130} max={100} unit="%" />
       <Progress label="Odd" value="much" max={0} />
       <Progress label="Rate" value={77.5} />
       <Progress label="Steps" value={2} max={6} unit="of 6 steps" />
       <Progress label="Spent" value={620} max={1800} unit="$" />`,
    ),
  );
  await expect(sandbox.ui.locator('.iui-label')).toHaveText([
    'Done 42%',
    'Budget 1,240 / 1,600kg',
    'Tasks 3 / 6',
    'Load 130%',
    'Odd 0 / 0',
    'Rate 77.5%',
    'Steps 2of 6 steps',
    'Spent $620 / $1,800',
  ]);
  const bars = sandbox.ui.getByRole('progressbar');
  const filled = await bars.evaluateAll((all) =>
    all.map((bar) => bar.getAttribute('aria-valuenow') ?? ''),
  );
  // Older versions of Ant Design leave out the decimals.
  for (const text of filled) expect(text).toMatch(/^\d+(\.\d)?$/);
  expect(filled.map(Number).map(Math.floor)).toEqual([
    ...[42, 77, 50, 100, 0, 77, 33, 34],
  ]);
  await expect(bars.nth(1)).toHaveAccessibleName('Budget');
});

test('signs of money stand before the amount', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Stat label="a" value={-1200} unit="$" /><Stat label="b" value="1234.50" unit="US$" />
       <Stat label="c" value={5} unit="kg" /><Stat label="d" value={NaN} unit="$" />
       <Slider label="e" value={3000} min={0} max={9000} unit="$" onChange={() => {}} />
       <NumberInput label="f" value={4000} unit="\u20ac" onChange={() => {}} />
       <Chart type="pie" data={[{ n: 'x', v: 1500 }, { n: 'y', v: 500 }]} x="n" y="v" unit="$" />`,
    ),
  );
  const { ui } = sandbox;
  await expect(ui.locator('.iui-figure')).toHaveText([
    ...['-$1,200', 'US$1,234.50', '5kg', '\u2014$'],
  ]);
  await expect(ui.locator('.iui-now')).toHaveText('$3,000');
  await expect(ui.locator('.iui-slice b')).toHaveText(['$1,500', '$500']);
  const field = ui.getByRole('spinbutton', { name: 'f' });
  await expect(field).toHaveValue('4,000');
  const [sign, box] = await Promise.all([
    ui.locator('.iui-unit', { hasText: '\u20ac' }).boundingBox(),
    field.boundingBox(),
  ]);
  expect(sign?.x).toBeLessThan(box?.x as number);
});

test('figures and fields begin lines of their own', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Slider label="one" value={1} /><Slider label="two" value={2} />
       <Stat label="three" value={3} /><Stat label="four" value={4} />
       <NumberInput label="five" value={5} />`,
    ),
  );
  const parts = sandbox.ui.locator('.iui-field, .iui-stat');
  await expect(parts).toHaveCount(5);
  const tops = await parts.evaluateAll((all) =>
    all.map((one) => one.getBoundingClientRect().top),
  );
  const [one, two, three, four, five] = tops as number[];
  expect([two, four]).toEqual([one, three]);
  expect(three).toBeGreaterThan(one as number);
  expect(five).toBeGreaterThan(three as number);
});

test.describe('a growing reply', () => {
  const source = `export default function App() {
  const [name, setName] = useState('');
  const rows = [{ a: 1 }, { a: 2 }];
  return (
    <Stack>
      <TextInput label="name" value={name} onChange={setName} />
      <Text content={'v=' + name} />
      <Table columns={[{ key: 'a', title: 'A' }]} rows={rows} />
      <Text content="the end" />
    </Stack>
  );
}`;

  test('is drawn piece by piece and keeps what the user typed', async ({
    sandbox,
  }) => {
    const cut = source.indexOf('<Table');
    await sandbox.show(source.slice(0, 60), true);
    await expect(sandbox.ui).toHaveText('loading');
    await sandbox.update(source.slice(0, cut + 8), true);
    await sandbox.ui.getByLabel('name').fill('abc');
    await expect(sandbox.ui).toContainText('v=abc');
    for (let end = cut; end < source.length; end += 9) {
      await sandbox.update(source.slice(0, end), true);
      await expect(sandbox.ui).toContainText('v=abc');
    }
    await sandbox.update(source);
    await expect(sandbox.ui).toContainText('the end');
    await expect(sandbox.ui).toContainText('v=abc');
    await expect(sandbox.ui.getByLabel('name')).toHaveValue('abc');
    expect(await sandbox.errors()).toEqual([]);
  });

  test('reports a program that stays broken only at the end', async ({
    sandbox,
  }) => {
    const broken = app('<Text content={missing.name} />');
    await sandbox.show(broken, true);
    await sandbox.page.waitForTimeout(300);
    expect(await sandbox.errors()).toEqual([]);
    await sandbox.update(broken);
    await expect(sandbox.ui).toHaveText('failed');
    expect(await sandbox.errors()).toEqual([
      { code: 'render', message: expect.stringContaining('missing') },
    ]);
  });
});

test('a button shows its whole label', async ({ sandbox }) => {
  // Ant Design moves two Chinese characters apart.
  await sandbox.show(
    app(
      `<Button label="\u8ba1\u7b97" onClick={() => {}} /><Button label="${'long label '.repeat(18)}" onClick={() => {}} />`,
    ),
  );
  const buttons = sandbox.ui.getByRole('button');
  await expect(buttons).toHaveCount(2);
  await expect(buttons.first()).toHaveText('\u8ba1\u7b97');
  const [short, long] = await buttons.evaluateAll((all) =>
    all.map((button) => {
      const text = button.firstElementChild as HTMLElement;
      const [outer, inner] = [button, text].map((element) =>
        element.getBoundingClientRect(),
      ) as [DOMRect, DOMRect];
      return {
        height: outer.height,
        isInside: inner.width <= outer.width && inner.height <= outer.height,
        isCut: text.scrollWidth > text.clientWidth && text.clientWidth > 0,
      };
    }),
  );
  expect(short).toEqual({ height: 32, isInside: true, isCut: false });
  expect(long).toMatchObject({ isInside: true, isCut: false });
  expect(long?.height).toBeGreaterThan(50);
});

test('a chart can change its type', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Select label="type" value={type} options={['bar', 'pie', 'line']} onChange={setType} />
       <Chart type={type} data={[{ n: 'a', v: 1 }, { n: 'b', v: 3 }]} x="n" y="v" />`,
      "const [type, setType] = useState('bar')",
    ),
  );
  const { ui } = sandbox;
  for (const type of ['pie', 'line', 'bar']) {
    await ui.getByText(type, { exact: true }).click();
    const chart = ui.locator(`[data-chart="${type}"]`);
    await expect(chart.locator('canvas')).toBeVisible();
    // Written by ECharts, so the chart in this place is one it knows.
    await expect(chart).toHaveAttribute('aria-label', /3/);
  }
});

test.describe('a chart with new values', () => {
  /** A chart whose values change with a click, and its picture. */
  const changing =
    (props: string, first: string, second: string) =>
    (at = 0) =>
      app(
        `<Chart ${props} data={at ? ${second} : ${first}} x="n" />
       <Button label="change" onClick={() => setAt(1 - at)} />`,
        `const [at, setAt] = useState(${at})`,
      );
  const rows = (...values: (number | null)[]) =>
    JSON.stringify(values.map((v, i) => ({ n: `n${'abcd'[i]}`, v, w: i })));
  const paint = ({ ui }: Sandbox) =>
    ui.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL());
  /** Shows a program, and returns its chart once that stands still. */
  const show = async (sandbox: Sandbox, source: string) => {
    await sandbox.show(source);
    await expect(sandbox.ui.locator('canvas')).toHaveCount(1);
    await sandbox.page.waitForTimeout(600);
    return paint(sandbox);
  };
  const heightOf = ({ ui }: Sandbox) =>
    ui.locator('canvas').evaluate((c) => c.clientHeight);
  /** Every picture of the chart in the second after a click. */
  const change = ({ ui }: Sandbox, clicks = 1) =>
    ui.evaluate(async (box, times) => {
      const seen: string[] = [];
      const end = performance.now() + 1000;
      while (performance.now() < end || times > 0) {
        // One click in every fourth frame.
        if (times > 0 && seen.length % 4 === 0) {
          times -= 1;
          box.querySelector('button')?.click();
        }
        await new Promise(requestAnimationFrame);
        seen.push(box.querySelector('canvas')?.toDataURL() ?? '');
      }
      return seen;
    }, clicks);

  test.beforeEach(({ sandbox }) =>
    sandbox.page.evaluate(() => window.host.animate(true)),
  );

  // Whatever is left of the old values would be seen here.
  for (const [name, props, first, second] of [
    ['lying bars', 'type="bar" y="v"', rows(5, 3, 9), rows(200, 7000, 1.5)],
    [
      'upright bars, some below zero',
      'type="bar" y={["v", "w"]}',
      rows(-5, 3, 9, 1),
      rows(50, null, 900, 1000),
    ],
    [
      'a line',
      'type="line" y="v"',
      rows(1, null, 3, 4),
      rows(9, 8, null, 1000),
    ],
    ['a pie', 'type="pie" y="v"', rows(1, 2, 3), rows(3, 1, 9)],
  ] as const) {
    test(`moves to them and looks as if new: ${name}`, async ({ sandbox }) => {
      const source = changing(props, first, second);
      const wanted = await show(sandbox, source(1));
      const before = await show(sandbox, source());
      const seen = await change(sandbox);
      expect(seen.at(-1)).toBe(wanted);
      const between = new Set(seen);
      between.delete(before);
      between.delete(wanted);
      expect(between.size).toBeGreaterThan(2);
    });
  }

  test('is drawn anew when its bars turn', async ({ sandbox }) => {
    // Five names of two lines: lying or upright, the chart has the same height.
    await sandbox.page.addStyleTag({ content: '#ui { width: 240px }' });
    const list = (...values: number[]) =>
      JSON.stringify(
        values.map((v, i) => ({ n: `Department ${'ABCDE'[i]} north`, v })),
      );
    const up = list(5, -3, 9, 4, 7);
    const lying = list(5, 3, 9, 4, 7);
    for (const [first, second] of [
      [lying, up],
      [up, lying],
    ] as const) {
      const source = changing('type="bar" y="v"', first, second);
      const wanted = await show(sandbox, source(1));
      const height = await heightOf(sandbox);
      const before = await show(sandbox, source());
      expect(await heightOf(sandbox)).toBe(height);
      const seen = new Set(await change(sandbox));
      seen.delete(before);
      expect([...seen]).toEqual([wanted]);
    }
  });

  test('follows fast changes at once', async ({ sandbox }) => {
    const source = changing('type="bar" y="v"', rows(5, 3), rows(2, 8));
    const [second, first] = [
      await show(sandbox, source(1)),
      await show(sandbox, source()),
    ];
    // The first one after a rest moves, and the next one ends that.
    const seen = await change(sandbox, 6);
    expect(seen.at(-1)).toBe(first);
    const still = seen.slice(8).filter((now) => now !== first);
    expect(new Set(still)).toEqual(new Set([second]));
  });

  test('does not move if the reader wants less motion', async ({ sandbox }) => {
    await sandbox.page.emulateMedia({ reducedMotion: 'reduce' });
    const source = changing('type="bar" y="v"', rows(5, 3), rows(2, 8));
    const wanted = await show(sandbox, source(1));
    const before = await show(sandbox, source());
    const seen = new Set(await change(sandbox));
    seen.delete(before);
    expect([...seen]).toEqual([wanted]);
  });
});

test('new parts of a UI fade in, if motion is wanted', async ({ sandbox }) => {
  const { page, ui } = sandbox;
  const source = app(
    `<Button label="more" onClick={() => setN(n + 1)} />{n > 0 && <Note text="new" />}`,
    'const [n, setN] = useState(0)',
  );
  const animationsOf = () =>
    ui
      .locator('.iui-col > *')
      .evaluateAll((all) =>
        all.map((one) => getComputedStyle(one).animationDuration),
      );
  await sandbox.show(source);
  await expect(ui.getByRole('button')).toBeVisible();
  expect(await animationsOf()).toEqual(['0s']);
  await page.evaluate(() => window.host.animate(true));
  await expect.poll(animationsOf).toEqual(['0.16s']);
  await page.waitForTimeout(300);
  await ui.getByRole('button').click();
  await expect(ui.getByText('new')).toBeVisible();
  // Only what is new.
  const button = ui.locator('.iui-col > *').first();
  expect(await button.evaluate((one) => one.getAnimations().length)).toBe(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const names = ui
    .locator('.iui-col > *')
    .evaluateAll((all) =>
      all.map((one) => getComputedStyle(one).animationName),
    );
  expect(await names).toEqual(['none', 'none']);
});

test('a chart on a hidden tab fills its place once it is shown', async ({
  sandbox,
}) => {
  await sandbox.show(
    app(
      `<Tabs>
         <TabItem label="First"><Text content="one" /></TabItem>
         <TabItem label="Second"><Chart type="bar" x="a" y="b" data={[{ a: 'p', b: 1 }]} /></TabItem>
       </Tabs>`,
    ),
  );
  await expect(sandbox.ui.locator('[data-chart] > div')).toBeAttached();
  await sandbox.ui.getByRole('tab', { name: 'Second' }).click();
  const canvas = sandbox.ui.locator('canvas');
  await expect
    .poll(async () => (await canvas.boundingBox())?.width)
    .toBeGreaterThan(300);
});

test('many UIs share a few Workers and keep their state', async ({
  sandbox,
}) => {
  const counter = (i: number) =>
    app(
      `<Button label={'add ' + ${i}} onClick={() => setN(n + 1)} /><Text content={'${i}:' + n + '.'} /><p>${'line<br />'.repeat(12)}</p>`,
      `const [n, setN] = useState(0)`,
    );
  const { page } = sandbox;
  // The placeholders are short: without this, all of them are near the screen.
  await page.addStyleTag({ content: '[id^="ui"] { min-height: 200px }' });
  await sandbox.showAll(
    Array.from({ length: 30 }, (_, i) => ({
      key: `ui${i}`,
      source: counter(i),
    })),
  );
  const at = (i: number) => page.locator(`#ui${i}`);
  // Those far away have not started yet.
  await expect(at(0)).toContainText('0:0.');
  await expect(at(29)).toHaveText('loading');
  expect((await sandbox.workers()).most).toBeLessThan(10);

  for (let i = 0; i < 30; i += 3) {
    await at(i).getByRole('button').click();
    await expect(at(i)).toContainText(`${i}:1.`);
  }
  expect((await sandbox.workers()).now).toBeLessThanOrEqual(6);
  // The first ones lost their Workers long ago.
  await at(0).getByRole('button').click();
  await expect(at(0)).toContainText('0:2.');
  await sandbox.showAll([]);
  await expect.poll(async () => (await sandbox.workers()).now).toBe(0);
});

test('a choice that is not among the options is shown', async ({ sandbox }) => {
  const heights = [];
  for (const [value, shown] of [
    ['a', 'First'],
    ['', ''],
    ['c', 'c'],
  ]) {
    await sandbox.show(
      app(
        `<Select label="choice" value="${value}" options={[{ value: 'a', label: 'First' }]} onChange={() => {}} />`,
      ),
    );
    const select = sandbox.ui.locator('.ant-select');
    await expect(select).toHaveText(shown as string);
    heights.push((await select.boundingBox())?.height);
  }
  expect(new Set(heights).size).toBe(1);
  expect(heights[0]).toBeGreaterThan(30);
});

test('a slider finds steps for its numbers', async ({ sandbox }) => {
  for (const [numbers, first, next] of [
    ['min={0} max={1} value={v}', '0', '0.01'],
    ['min={0} max={100} value={v ?? 100 / 3}', '33.3333', '33.34'],
  ] as const) {
    await sandbox.show(
      app(
        `<Slider label="rate" ${numbers} onChange={setV} />`,
        `const [v, setV] = useState(${first === '0' ? 0 : undefined})`,
      ),
    );
    await expect(sandbox.ui).toContainText(first);
    await sandbox.ui.getByRole('slider').press('ArrowRight');
    await expect(sandbox.ui).toContainText(next);
  }
});

const LONG = 'a text that is as long as a sentence ';

test('nothing is cut off on a phone', async ({ sandbox }) => {
  await sandbox.page.addStyleTag({
    content: '#root { width: 340px !important }',
  });
  await sandbox.show(
    app(
      `<Select label="answer" value="b" options={[{ value: 'a', label: '${LONG.repeat(3)}one' }, { value: 'b', label: '${LONG.repeat(3)}two' }]} onChange={() => {}} />
       <Table columns={[{ key: 'a', title: 'A' }, { key: 'b', title: 'B' }]} rows={[{ a: 'x', b: '${LONG.repeat(3)}' }]} />
       <Chart type="pie" data={[{ n: '${LONG}', v: 1 }, { n: 'short', v: 3 }]} x="n" y={['v']} />
       <Chart type="bar" data={[{ n: 'x', '${LONG}': 1, other: 2 }]} x="n" y={['${LONG}', 'other']} />`,
    ),
  );
  const { ui, page } = sandbox;
  await expect(ui.locator('canvas')).toHaveCount(2);
  await expect(ui.locator('.iui-slice').last()).toContainText('75%');
  await ui.getByLabel('answer').click();
  await expect(page.getByRole('listbox')).toBeAttached();
  const cut = await page.evaluate((text) => {
    const walker = document.createTreeWalker(document.body, 4);
    const all: string[] = [];
    let seen = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement as HTMLElement;
      if (!node.nodeValue?.includes(text) || !parent.checkVisibility())
        continue;
      seen++;
      const range = document.createRange();
      range.selectNodeContents(node);
      const { right, bottom } = range.getBoundingClientRect();
      for (let box: HTMLElement | null = parent; box; box = box.parentElement) {
        if (getComputedStyle(box).overflowX === 'visible') continue;
        const edge = box.getBoundingClientRect();
        if (right > edge.right + 1 || bottom > edge.bottom + 1) {
          all.push(box.className);
          break;
        }
      }
    }
    return { seen, all };
  }, LONG.trim());
  // The chosen answer, both options, the cell and both legends.
  expect(cut).toEqual({ seen: 6, all: [] });
});

test('understands programs written for other libraries', async ({
  sandbox,
}) => {
  await sandbox.show(
    app(
      `<Table columns={['name']} rows={[{ name: 'object row' }]} />
       <Table columns={['name']} rows={[['list row']]} />
       <Table columns={[{ title: 'Name', dataIndex: 'n', key: 'x' }]} rows={[{ n: 'by index' }]} />
       <Steps items={['only a title']} />
       <Select label="years" value={10} options={[{ value: '10', label: 'ten' }]} onChange={() => {}} />
       <Slider label="rate" min={1} max={5} value={rate} onChange={setRate} />`,
      'const [rate, setRate] = useState(3.6)',
    ),
  );
  const { ui, page } = sandbox;
  for (const text of [
    'object row',
    'list row',
    'by index',
    'only a title',
    'ten',
  ]) {
    await expect(ui.getByText(text, { exact: true })).toBeVisible();
  }
  await ui.getByRole('slider').focus();
  await page.keyboard.press('ArrowRight');
  await expect(ui).toContainText('3.7');
});

test('a slider moves in the steps of the program', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Slider label="rate" min={0} max={100} step={5} value={n} onChange={setN} />`,
      'const [n, setN] = useState(10)',
    ),
  );
  await sandbox.ui.getByRole('slider').focus();
  await sandbox.page.keyboard.press('ArrowRight');
  await expect(sandbox.ui).toContainText(/15/);
});

test('says so when only a part of the data is drawn', async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<Chart type="line" data={many(1500)} x="n" y={['v']} />
       <Chart type="line" data={many(1000)} x="n" y={['v']} />
       <Steps items={many(150)} />
       <Tabs>{many(60).map(({ title }) => <TabItem key={title} label={title} />)}</Tabs>`,
      'const many = (length) => Array.from({ length }, (_, i) => ({ n: i, v: i, title: "t" + i }))',
    ),
  );
  const notes = sandbox.ui.getByText(/^\u53ea\u663e\u793a/);
  await expect(notes).toHaveCount(3);
  const numbers = (await notes.allTextContents()).map((text) =>
    text.match(/\d+/g)?.map(Number),
  );
  expect(numbers).toEqual([
    [1000, 1500],
    [100, 150],
    [50, 60],
  ]);
});

test('the words of the components follow the page', async ({ sandbox }) => {
  const speak = (english: boolean) =>
    sandbox.page.evaluate((yes) => window.host.speakEnglish(yes), english);
  await sandbox.show(
    app(
      `<Tabs>
        <TabItem label="A"><Chart type="bar" data={rows} x="n" y={['v']} /></TabItem>
        <TabItem label="B"><Chart type="pie" data={rows.slice(0, 9)} x="n" y={['v']} /></TabItem>
      </Tabs>`,
      'const rows = Array.from({ length: 1100 }, (_, i) => ({ n: `n${i}`, v: i + 1 }))',
    ),
  );
  const charts = sandbox.ui.locator('[data-chart]');
  await expect(charts.first().locator('canvas')).toHaveCount(1);
  // One of the charts is on a hidden tab meanwhile.
  await speak(true);
  await expect(
    sandbox.ui.getByText('Showing the first 1000 of 1100'),
  ).toBeVisible();
  await expect(charts.first()).toHaveAttribute('aria-label', /This is a chart/);
  await sandbox.ui.getByRole('tab', { name: 'B' }).click();
  await expect(charts.last()).toHaveAttribute('aria-label', /Other/);
  await expect(charts.last().locator('canvas')).toHaveCount(1);
  await speak(false);
  await expect(charts.last()).not.toHaveAttribute('aria-label', /Other/);
  await expect(charts.last().locator('canvas')).toHaveCount(1);
});
