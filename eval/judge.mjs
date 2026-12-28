// Decides whether a reply is right: draws it, uses it, and compares what it
// shows with what the request expects. The page is eval/page.tsx.
import { CJK } from '../scripts/cjk.mjs';
import { START } from './requests/start.mjs';

/** The code inside each `ui` block. */
const codesOf = (reply) =>
  [...reply.matchAll(/^```ui[^\n]*\n([\s\S]*?)(?:\n```|$(?![\s\S]))/gm)].map(
    ([, code]) => code,
  );

const numbersIn = (text) =>
  (text.match(/-?\d[\d,]*(?:\.\d+)?/g) ?? []).map((word) =>
    Number(word.replaceAll(',', '')),
  );
// Wide enough for a rounded number, and not for a wrong formula.
const near = (a, b) => Math.abs(a - b) <= Math.max(0.006, Math.abs(b) * 0.0001);
const shows = (text, choices) => {
  const numbers = numbersIn(text);
  return choices.some((choice) => numbers.some((n) => near(n, choice)));
};

/**
 * Whether the words stand one after the other, as in a ranking: in one of the
 * tables, or somewhere in the text if no table has them all.
 */
const isInOrder = (words, { tables, visible }) => {
  const others = `[^${words.join('')}]*`;
  const lists = tables.filter((table) =>
    words.every((word) => table.includes(word)),
  );
  const pattern = new RegExp(words.join(others));
  return (lists.length > 0 ? lists : [visible]).some((text) =>
    pattern.test(text),
  );
};

/**
 * Whether something is new on screen. A text that only holds other numbers than
 * before isn't, unless there is more of it: a warning that is always there
 * may show the rate, but the count of a list is a number by itself.
 */
const isFresh = (pattern, now, before) => {
  const matches = (pieces) => pieces.filter((piece) => pattern.test(piece));
  const words = (piece) => piece.replace(/[\d.,]/g, '').trim();
  if (matches(now).length > matches(before).length) return true;
  const old = new Set(before.map(words));
  return matches(now).some((piece) => words(piece) && !old.has(words(piece)));
};

/** What is wrong with the screen, compared with an expectation. */
const compare = (see, screen, before) => {
  const { visible, charts, rows } = screen;
  const all = before ? visible : screen.all;
  const data = JSON.stringify(charts.map((chart) => chart.data));
  const faults = [];
  for (const choices of see.numbers ?? []) {
    if (!shows(`${all} ${data}`, choices)) {
      faults.push(`${choices[0]} is missing`);
    }
  }
  if (see.text && !see.text.test(all)) faults.push(`no ${see.text}`);
  for (const word of see.words ?? []) {
    if (!all.includes(word)) faults.push(`${word} is missing`);
  }
  if (see.notText?.test(all)) {
    faults.push(`${see.notText.exec(all)[0]} is still there`);
  }
  const listed = rows.length > 0 ? rows.join(' ') : visible;
  for (const word of see.notRows ?? []) {
    if (listed.includes(word)) faults.push(`the row ${word} is still there`);
  }
  if (see.order && !isInOrder(see.order, screen)) {
    faults.push(`not in the order ${see.order}`);
  }
  if (see.fresh) {
    if (!isFresh(see.fresh, screen.pieces, before.pieces)) {
      faults.push(`nothing new ${see.fresh}`);
    }
  }
  if (see.current && screen.current !== null) {
    if (!screen.current.toLowerCase().includes(see.current)) {
      faults.push(`stands at ${screen.current}`);
    }
  }
  if (see.chart || see.points || see.chartType) {
    if (charts.length === 0) faults.push('no chart');
    for (const choices of see.chart ?? []) {
      if (!shows(data, [choices].flat())) {
        faults.push(`the chart lacks ${choices}`);
      }
    }
    const longest = Math.max(0, ...charts.map((chart) => chart.data.length));
    if (longest < (see.points ?? 0)) faults.push(`only ${longest} points`);
    const type = see.chartType;
    if (type && !charts.some((chart) => type.test(chart.type))) {
      faults.push(`no ${type} chart`);
    }
  }
  if (screen.tabs < (see.tabs ?? 0)) faults.push(`${screen.tabs} tabs`);
  if (see.picture && !screen.picture) faults.push('no picture');
  return faults;
};

/** Mistakes that are wrong in any UI. */
const blemishes = ({ all, errors, charts, picture }) => [
  // An error in a frame comes again with every start.
  ...new Set(errors.map((error) => `error ${error}`)),
  ...(/\b(NaN|undefined|Infinity)\b|\[object/.exec(all) ?? [])
    .slice(0, 1)
    .map((word) => `shows ${word}`),
  ...(/="[^"]*(NaN|undefined|Infinity)/.exec(picture) ?? [])
    .slice(1)
    .map((word) => `draws ${word}`),
  ...(/\d\.\d{6,}/.exec(all) ?? []).map((word) => `not rounded: ${word}`),
  // The names of several series are on screen, and readers aren't programmers.
  ...charts
    .flatMap(({ y }) => (y.length > 1 ? y : []))
    .filter((name) => /^[a-z][a-zA-Z0-9_]*$/.test(name))
    .map((name) => `a series is called ${name}`),
];

/** Two or more words: a single one may be a name, such as Excel. */
const ENGLISH = /\b[A-Za-z]{3,} +[A-Za-z]{3,}/;

/** The first text that isn't in the language of the request. */
const foreign = (request, pieces) => {
  const isWrong = CJK.test(request.ask)
    ? (piece) => ENGLISH.test(piece) && !CJK.test(piece)
    : (piece) => CJK.test(piece);
  const piece = pieces.find(isWrong);
  return piece === undefined ? [] : [`another language: ${piece.slice(0, 80)}`];
};

/** Drags the first thing that can be dragged. Returns what went wrong. */
const drag = async (page) => {
  const handle = page.locator('svg [style*="grab"]').first();
  if ((await handle.count()) === 0) return 'nothing to drag';
  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox();
  if (!box) return 'nothing to drag';
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (const by of [15, 30, 45]) {
    await page.mouse.move(x - by, y - by / 2, { steps: 3 });
  }
  await page.mouse.up();
  return null;
};

/** Uses a picture. Returns what it didn't do. */
const tryPicture = async (page, step) => {
  const read = () => page.evaluate(() => window.page.read().picture);
  const changes = async (from) => {
    for (let i = 0; i < 10; i++) {
      await page.waitForTimeout(100);
      if ((await read()) !== from) return true;
    }
    return false;
  };
  const before = await read();
  if (step.drag) {
    const fault = await drag(page);
    if (fault) return [fault];
    return (await changes(before)) ? [] : ['dragging changes nothing'];
  }
  if (await changes(before)) return [];
  const fault = await page.evaluate(
    (label) => window.page.click(label),
    START.source,
  );
  if (fault) return [fault];
  // The click itself may change something, once.
  const after = await read();
  return (await changes(after)) ? [] : ['the picture does not move'];
};

const use = async (page, step, before) => {
  if (step.moves || step.drag) {
    const faults = await tryPicture(page, step);
    return { faults, screen: await page.evaluate(() => window.page.read()) };
  }
  const actions = [
    ...(step.set ?? []).map(([label, value]) => ['set', label.source, value]),
    ...(step.setAny ? [['setAny', step.setAny]] : []),
    ...(step.click ? [['click', step.click.source]] : []),
  ];
  // Fields that only some of the right answers have.
  for (const [label, value] of step.may ?? []) {
    await page.evaluate(
      ([pattern, next]) => window.page.set(pattern, next),
      [label.source, value],
    );
  }
  if (step.may) before = await page.evaluate(() => window.page.read());
  for (const [action, ...args] of actions) {
    const fault = await page.evaluate(
      ([name, values]) => window.page[name](...values),
      [action, args],
    );
    if (fault) return { faults: [fault], screen: before };
  }
  const screen = await page.evaluate(() => window.page.read());
  const faults = compare(step.see ?? {}, screen, before);
  const asked = screen.asks.slice(before.asks.length);
  if (step.ask && !step.ask.test(asked.at(-1) ?? '')) {
    faults.push(`asked ${JSON.stringify(asked.at(-1) ?? null)}`);
  }
  const isSame = JSON.stringify(screen) === JSON.stringify(before);
  if (step.click && isSame) faults.push('the click did nothing');
  if (step.changed && screen.visible === before.visible) {
    faults.push('nothing changed');
  }
  return { faults, screen };
};

/** Runs in the page: whether every chart that can be seen is drawn. */
const arePlotted = () =>
  [...document.querySelectorAll('[data-chart]')].every(
    (chart) => chart.clientWidth === 0 || chart.querySelector('canvas'),
  );

/** What is wrong with a reply. `shot` is a file for a screenshot, if any. */
export const judge = async (page, request, reply, shot) => {
  const [code, ...more] = codesOf(reply);
  if (!request.ui) {
    const isUI = code !== undefined || /export default function/.test(reply);
    // The language of a text is up to the prompt of the host.
    return isUI ? ['a UI nobody needs'] : [];
  }
  if (code === undefined) return ['no UI'];

  await page.waitForFunction(() => window.page);
  const language = CJK.test(request.ask) ? 'zh' : 'en';
  await page.evaluate(
    ([source, words]) => window.page.show(source, words),
    [code, language],
  );
  const isPlotted = await page
    .waitForFunction(arePlotted, undefined, { timeout: 5000 })
    .then(
      () => true,
      () => false,
    );
  if (shot) await page.screenshot({ path: shot, fullPage: true });
  let screen = await page.evaluate(() => window.page.read());
  if (!`${screen.all}${screen.picture}`.trim() && screen.charts.length === 0) {
    return ['nothing drawn', ...blemishes(screen)];
  }
  const faults = compare(request.see ?? {}, screen);
  for (const [i, step] of (request.steps ?? []).entries()) {
    const result = await use(page, step, screen);
    faults.push(...result.faults.map((fault) => `step ${i + 1}: ${fault}`));
    screen = result.screen;
  }
  // The words around the UI count as well, without the code of others.
  const around = reply.replace(/^```[\s\S]*?(?:^```|$(?![\s\S]))/gm, '');
  const pieces = [...screen.parts, ...screen.asks];
  if (language === 'zh' && !pieces.some((piece) => CJK.test(piece))) {
    faults.push('another language: nothing in Chinese');
  }
  faults.push(...foreign(request, [...pieces, ...around.split('\n')]));
  if (more.length > 0) faults.push(`${more.length + 1} UIs`);
  if (!isPlotted) faults.push('a chart stays empty');
  return [...faults, ...blemishes(screen)];
};
