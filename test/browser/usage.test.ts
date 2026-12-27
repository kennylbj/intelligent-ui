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
  await sandbox.showAll(
    Array.from({ length: 30 }, (_, i) => ({
      key: `ui${i}`,
      source: counter(i),
    })),
  );
  const { page } = sandbox;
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
