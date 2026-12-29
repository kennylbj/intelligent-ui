import type { Page } from '@playwright/test';
import { app, expect, type Sandbox, test } from './helpers.js';

/** A ball that rolls while it is told to, and counts the frames. */
const rolling = (running = true, each = 'setN(n + 1)') =>
  app(
    `<svg viewBox="0 0 100 50"><circle cx={n % 100} cy={25} r={5} /></svg>
     <Text content={'n=' + n} />
     <Button label="toggle" onClick={() => setRunning(!running)} />`,
    `const [n, setN] = useState(0); const [running, setRunning] = useState(${running});
     useFrame((dt) => { ${each}; }, running)`,
  );

const countOf = async (sandbox: Sandbox, id = 'ui'): Promise<number> => {
  const text = await sandbox.page.locator(`#${id}`).textContent();
  return Number(/n=(\d+)/.exec(text ?? '')?.[1]);
};

/** How far a picture moves on within a time. */
const progress = async (sandbox: Sandbox, ms = 500, id = 'ui') => {
  const before = await countOf(sandbox, id);
  await sandbox.page.waitForTimeout(ms);
  return (await countOf(sandbox, id)) - before;
};

const toggle = (sandbox: Sandbox) =>
  sandbox.ui.getByRole('button', { name: 'toggle' }).click();

test('a picture moves until it is told to stop', async ({ sandbox }) => {
  await sandbox.show(rolling(false));
  await expect(sandbox.ui).toContainText('n=0');
  expect(await progress(sandbox)).toBe(0);
  await toggle(sandbox);
  await expect.poll(() => countOf(sandbox)).toBeGreaterThan(20);
  await toggle(sandbox);
  await sandbox.page.waitForTimeout(100);
  const sent = (await sandbox.sent()).length;
  expect(await progress(sandbox)).toBe(0);
  expect((await sandbox.sent()).length).toBe(sent);
});

test('a picture off the screen rests and goes on later', async ({
  sandbox,
}) => {
  await sandbox.show(rolling());
  await expect.poll(() => countOf(sandbox)).toBeGreaterThan(5);
  await sandbox.page.addStyleTag({ content: 'body { height: 5000px }' });
  await sandbox.page.evaluate(() => window.scrollTo(0, 3000));
  await sandbox.page.waitForTimeout(200);
  expect(await progress(sandbox)).toBe(0);
  await sandbox.page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => progress(sandbox)).toBeGreaterThan(5);
});

test('more pictures than Workers take turns and lose nothing', async ({
  sandbox,
}) => {
  const { page } = sandbox;
  await page.addStyleTag({ content: '[id^="ui"] { min-height: 600px }' });
  await sandbox.showAll(
    Array.from({ length: 9 }, (_, i) => ({ key: `ui${i}`, source: rolling() })),
  );
  const last: number[] = [];
  for (let i = 0; i < 9; i++) {
    await page.locator(`#ui${i}`).scrollIntoViewIfNeeded();
    await expect.poll(() => countOf(sandbox, `ui${i}`)).toBeGreaterThan(10);
    last.push(await countOf(sandbox, `ui${i}`));
  }
  expect((await sandbox.workers()).now).toBeLessThanOrEqual(6);
  await page.locator('#ui0').scrollIntoViewIfNeeded();
  await expect.poll(() => progress(sandbox, 200, 'ui0')).toBeGreaterThan(0);
  expect(await countOf(sandbox, 'ui0')).toBeGreaterThan(last[0] as number);
  expect(await sandbox.errors()).toEqual([]);
});

test('an endless loop in a frame stops the picture, not the UI', async ({
  sandbox,
}) => {
  await sandbox.show(
    rolling(false, 'setN(n + 1); if (n === 3) while (true) {}'),
  );
  await toggle(sandbox);
  await expect.poll(() => sandbox.errors()).toHaveLength(1);
  expect((await sandbox.errors())[0]?.code).toBe('timeout');
  const sent = (await sandbox.sent()).length;
  await sandbox.page.waitForTimeout(500);
  expect((await sandbox.sent()).length).toBe(sent);
  await toggle(sandbox);
  await expect(sandbox.ui).toContainText('n=4');
});

const press = async (
  page: Page,
  from: [number, number],
  to: [number, number],
) => {
  const box = await page.locator('#ui svg').first().boundingBox();
  if (!box) throw new Error('No picture');
  // The picture is 100 units wide.
  const at = ([x, y]: [number, number]) =>
    [box.x + (x * box.width) / 100, box.y + (y * box.width) / 100] as const;
  await page.mouse.move(...at(from));
  await page.mouse.down();
  await page.mouse.move(...at(to), { steps: 5 });
  await page.mouse.up();
};

const draggable = app(
  `<svg viewBox="0 0 100 50"><g transform="translate(5 5)">
     <Drag onMove={({ x, y }) => { setAt([x, y]); ask('dragged'); }}>
       <circle cx={at[0] - 5} cy={at[1] - 5} r={5} fill="red" />
     </Drag></g>
   </svg><Text content={at.map(Math.round).join()} />`,
  'const [at, setAt] = useState([20, 20])',
);

test('a progress bar keeps up with a picture', async ({ sandbox }) => {
  await sandbox.page.evaluate(() => window.host.animate(true));
  await sandbox.show(
    app(
      `<svg viewBox="0 0 100 10"><circle cx={t * 50} cy={5} r={2} /></svg>
       <Progress label="fuel" value={t * 50} />`,
      'const [t, setT] = useState(0); useFrame((dt) => setT((t) => t + dt), t < 2)',
    ),
  );
  const bar = sandbox.ui.getByRole('progressbar');
  const measure = () =>
    bar.evaluate((element) => {
      const rail = element.getBoundingClientRect().width;
      const track = [...element.querySelectorAll('*')].at(-1);
      const drawn = track?.getBoundingClientRect().width ?? 0;
      const value = Number(element.getAttribute('aria-valuenow'));
      return { value, behind: value - (100 * drawn) / rail };
    });
  await expect.poll(async () => (await measure()).value).toBeGreaterThan(30);
  expect((await measure()).behind).toBeLessThan(3);
});

test('dragging gives places in the picture', async ({ sandbox }) => {
  await sandbox.show(draggable);
  await expect(sandbox.ui).toContainText('20,20');
  await press(sandbox.page, [21, 20], [70, 40]);
  await expect(sandbox.ui).toContainText('70,40');
  // Beside the circle.
  await press(sandbox.page, [20, 20], [30, 30]);
  await expect(sandbox.ui).toContainText('70,40');
  // It can't be lost outside of the picture.
  await press(sandbox.page, [70, 40], [150, -20]);
  await expect(sandbox.ui).toContainText('100,0');
  expect(await sandbox.asks()).toEqual([]);
});

test('dragging works in ordinary React too', async ({ sandbox }) => {
  const { page } = sandbox;
  await page.goto('/direct');
  await page.waitForFunction(() => 'show' in window);
  await page.evaluate((code) => (window as any).show(code), draggable);
  await press(page, [21, 20], [70, 40]);
  await expect(page.locator('#ui')).toContainText('70,40');
});

test('shapes can be clicked, and the innermost one counts', async ({
  sandbox,
}) => {
  await sandbox.show(
    app(
      `<svg viewBox="0 0 100 50" onClick={() => setN('picture')}>
         <g onClick={() => setN('group')}><rect x={0} y={0} width={50} height={50} /></g>
         <rect x={0} y={0} width={20} height={20} fill="red" onClick={(e) => { e.stopPropagation(); setN('shape'); ask('hi'); }} />
       </svg><Text content={n} />`,
      `const [n, setN] = useState('')`,
    ),
  );
  for (const [at, name] of [
    [[10, 10], 'shape'],
    [[30, 30], 'group'],
    [[80, 30], 'picture'],
  ] as const) {
    await press(sandbox.page, [...at], [...at]);
    await expect(sandbox.ui).toContainText(name);
  }
  expect(await sandbox.asks()).toEqual(['hi']);
});

test('a picture loads nothing and touches nothing else', async ({
  sandbox,
}) => {
  const requests: string[] = [];
  sandbox.page.on('request', (request) => requests.push(request.url()));
  await sandbox.show(
    app(`
      <svg viewBox="0 0 100 50">
        <defs><linearGradient id="g"><stop offset="0" stopColor="rgb(1, 2, 3)" /></linearGradient>
          <filter id="f"><feImage href="/leak" /></filter>
          <clipPath id="c"><rect width={50} height={50} /></clipPath></defs>
        <style>{'body { display: none }'}</style><script>{'window.PWN = 1'}</script>
        <image href="/leak" xlinkHref="/leak" width={10} height={10} />
        <use href="/leak#x" /><a href="javascript:window.PWN=1"><text x={0} y={9}>shown</text></a>
        <foreignObject width={50} height={50}><iframe src="/leak" /></foreignObject>
        <animate attributeName="x" to="1" /><set attributeName="href" to="/leak" />
        <rect id="r" width={50} height={50} fill="url(#g)" clipPath="url(#c)" />
        {['url(/leak)', 'URL(/leak#g)', 'u\\\\72l(/leak)', '\\\\75 rl(/leak)', 'url(#g) url(/leak)', 'image-set("/leak" 1x)', 'var(--ui-ink, url(/leak))', 'var(--leak)'].map((leak, i) =>
          <rect key={i} width={9} height={9} fill={leak} stroke={leak} filter={leak} mask={leak} clipPath={leak} markerEnd={leak} cursor={leak} transform={leak} style={{ fill: leak }} onLoad={leak} />)}
      </svg>`),
  );
  await expect(sandbox.ui).toContainText('shown');
  await expect(
    sandbox.ui.locator(
      'image, use, a, style, script, iframe, foreignObject, filter, feImage, animate, set, #r, #g',
    ),
  ).toHaveCount(0);
  expect(await sandbox.ui.locator('rect').count()).toBe(10);
  expect(await sandbox.page.evaluate(() => 'PWN' in window)).toBe(false);
  expect(requests.filter((url) => url.includes('leak'))).toEqual([]);
  // The gradient of this picture is found under its new name.
  const fill = await sandbox.ui.locator('rect[id$="-r"]').evaluate((rect) => {
    const [, id = ''] = /#([^"')]+)/.exec(getComputedStyle(rect).fill) ?? [];
    return document.getElementById(id)?.tagName;
  });
  expect(fill).toBe('linearGradient');
});

test('a picture in the colours of the theme follows it', async ({
  sandbox,
}) => {
  const picture = (color: string) =>
    `<svg viewBox="0 0 100 50"><rect width={9} height={9} fill="var(--ui-panel)" /><text x={0} y={30}>a</text><circle r={9} fill="${color}" /></svg>`;
  await sandbox.show(
    app(['var(--ui-accent)', '#123456', 'red'].map(picture).join('')),
  );
  const read = () =>
    sandbox.ui.locator('svg[viewBox="0 0 100 50"]').evaluateAll((all) =>
      all.map((svg) => {
        const [, words] = [...svg.children].map((e) => getComputedStyle(e));
        return `${getComputedStyle(svg).backgroundColor} ${words?.fill}`;
      }),
    );
  const [WHITE, BLACK] = ['rgb(255, 255, 255)', 'rgb(0, 0, 0)'];
  const onWhite = [`${WHITE} ${BLACK}`, `${WHITE} ${BLACK}`];
  await expect.poll(read).toHaveLength(3);
  expect((await read()).slice(1)).toEqual(onWhite);
  const box = () =>
    sandbox.ui.locator('.iui').evaluate((e) => {
      const style = getComputedStyle(e);
      return ['ink', 'panel'].map((name) =>
        style.getPropertyValue(`--ui-${name}`),
      );
    });
  const light = await box();
  await sandbox.page.evaluate(() => window.host.darken(true));
  await expect.poll(box).not.toEqual(light);
  const [themed, ...others] = await read();
  expect(others).toEqual(onWhite);
  // Bright words on whatever is behind the picture.
  expect(themed).toMatch(/^rgba\(0, 0, 0, 0\) rgba?\(255, 255, 255/);
  // On white, the theme's own colours are those of a light page as well.
  const panels = await sandbox.ui
    .locator('rect')
    .evaluateAll((all) => all.map((rect) => getComputedStyle(rect).fill));
  expect(panels.slice(1)).toEqual(['rgb(245, 245, 245)', 'rgb(245, 245, 245)']);
  expect(panels[0]).not.toBe(panels[1]);
});

test('only the picture with a colour of its own stays on white', async ({
  sandbox,
}) => {
  // The same place within its section, and the same size.
  const picture = (fill: string) =>
    `<svg viewBox="0 0 100 50"><circle r={9} fill=${fill} stroke="var(--ui-line)" /></svg>`;
  await sandbox.show(
    app(
      `<Section title="a">${picture('{hot ? "#ff8a00" : "none"}')}</Section>
       <Section title="b">${picture('"var(--ui-accent)"')}</Section>
       <Button label="toggle" onClick={() => setHot(!hot)} />`,
      'const [hot, setHot] = useState(false)',
    ),
  );
  const pictures = sandbox.ui.locator('svg[viewBox="0 0 100 50"]');
  const read = () =>
    pictures.evaluateAll((all) =>
      all.map((svg) => getComputedStyle(svg).backgroundColor),
    );
  const [WHITE, NONE] = ['rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)'];
  await expect.poll(read).toEqual([NONE, NONE]);
  await toggle(sandbox);
  await expect.poll(read).toEqual([WHITE, NONE]);
  await toggle(sandbox);
  await expect(pictures.first().locator('circle')).toHaveAttribute(
    'fill',
    'none',
  );
  expect(await read()).toEqual([WHITE, NONE]);
  // Another program in the same place begins anew.
  await sandbox.update(
    app(`<Section title="c">${picture('"var(--ui-accent)"')}</Section>`),
  );
  await expect.poll(read).toEqual([NONE]);
});

test('a picture fits into its place', async ({ sandbox }) => {
  await sandbox.page.setViewportSize({ width: 900, height: 500 });
  const sizeOf = async (attributes: string) => {
    await sandbox.show(
      app(`<svg ${attributes}><rect width={5} height={5} /></svg>`),
    );
    const box = await sandbox.ui.locator('svg').boundingBox();
    return [Math.round(box?.width ?? 0), Math.round(box?.height ?? 0)];
  };
  const [full = 0, height] = await sizeOf('viewBox="0 0 400 200"');
  expect(full).toBeGreaterThan(400);
  expect(height).toBe(Math.round(full / 2));
  expect(
    await sizeOf('viewBox="0 0 400 200" width="100%" height="700"'),
  ).toEqual([full, height]);
  // Never higher than the screen.
  expect(await sizeOf('viewBox="0 0 100 400"')).toEqual([full, 400]);
  expect(await sizeOf('width={16} height={16}')).toEqual([16, 16]);
  expect(await sizeOf('width={2000} height={1000}')).toEqual([full, height]);
  expect((await sizeOf('height={120}'))[1]).toBe(120);
});

// A busy computer draws fewer frames, so this runs alone.
test('sixty frames a second, on a page with time to spare', {
  tag: '@alone',
}, async ({ sandbox }) => {
  await sandbox.show(
    app(
      `<svg viewBox="0 0 680 400">{Array.from({ length: 200 }, (_, i) =>
         <circle key={i} cx={(i * 37 + t * 50) % 680} cy={(i * 61) % 400} r={4} fill="#1677ff" />)}
         {Array.from({ length: 100 }, (_, i) => <rect key={i} x={i * 6} y={390} width={4} height={9} />)}</svg>
       <Text content={'n=' + n} />`,
      'const [t, setT] = useState(0); const [n, setN] = useState(0); useFrame((dt) => { setT(t + dt); setN(n + 1); })',
    ),
  );
  await expect.poll(() => countOf(sandbox)).toBeGreaterThan(5);
  await expect
    .poll(() => progress(sandbox, 1000), { timeout: 30_000 })
    .toBeGreaterThan(40);
});
