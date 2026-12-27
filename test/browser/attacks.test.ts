import { app, expect, type Sandbox, test } from './helpers.js';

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

// A busy computer shows up as a pause too, so these run one by one and get more
// than one chance. A page that is really blocked is blocked every time.
test.describe('the page goes on', () => {
  test.describe.configure({ mode: 'serial', retries: 4 });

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
