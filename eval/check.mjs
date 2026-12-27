// Draws the saved replies in a browser, uses them, and compares what they
// show with what the requests expect. Run `pnpm build` first.
//
//   pnpm eval:check <name> [name...] [--shots]
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { serve } from '../scripts/serve.mjs';
import { requests } from './requests/zh.mjs';

const PASS = 0.95;
const here = import.meta.dirname;
const names = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const shots = process.argv.includes('--shots');
if (names.length === 0) {
  console.error('Give the names of the runs to check.');
  process.exit(1);
}

/** The code inside the first `ui` block. */
const codeOf = (reply) =>
  /^```ui[^\n]*\n([\s\S]*?)(?:\n```|$(?![\s\S]))/m.exec(reply)?.[1];
const proseOf = (reply) =>
  reply.replace(/```[\s\S]*?(\n```|$(?![\s\S]))/g, ' ');

const numbersIn = (text) =>
  (text.match(/-?\d[\d,]*(?:\.\d+)?/g) ?? []).map((word) =>
    Number(word.replaceAll(',', '')),
  );
const near = (a, b) => Math.abs(a - b) <= Math.max(0.006, Math.abs(b) * 0.002);
const shows = (text, choices) => {
  const numbers = numbersIn(text);
  return choices.some((choice) => numbers.some((n) => near(n, choice)));
};

/** What is wrong with the screen, compared with an expectation. */
const compare = (see, screen, text) => {
  const faults = [];
  for (const choices of see.numbers ?? []) {
    if (!shows(text, choices)) faults.push(`${choices[0]} is missing`);
  }
  if (see.text && !see.text.test(text)) faults.push(`no ${see.text}`);
  for (const word of see.words ?? []) {
    if (!text.includes(word)) faults.push(`${word} is missing`);
  }
  if (see.notText?.test(text)) {
    faults.push(`${see.notText.exec(text)[0]} is still there`);
  }
  for (const word of see.notRows ?? []) {
    if (screen.rows.some((row) => row.includes(word))) {
      faults.push(`the row ${word} is still there`);
    }
  }
  if (see.order) {
    const order = screen.rows
      .map((row) => see.order.find((word) => row.includes(word)))
      .filter(Boolean)
      .slice(0, see.order.length);
    if (order.join() !== see.order.join()) faults.push(`order ${order}`);
  }
  if (see.chart || see.points) {
    const data = JSON.stringify(screen.charts);
    if (screen.charts.length === 0) faults.push('no chart');
    for (const number of see.chart ?? []) {
      if (!shows(data, [number])) faults.push(`the chart lacks ${number}`);
    }
    const longest = Math.max(0, ...screen.charts.map((rows) => rows.length));
    if (longest < (see.points ?? 0)) faults.push(`only ${longest} points`);
  }
  if (screen.tabs < (see.tabs ?? 0)) faults.push(`${screen.tabs} tabs`);
  return faults;
};

/** Mistakes that are wrong in any UI. */
const blemishes = ({ all, errors }) => [
  ...errors.map((error) => `error ${error}`),
  ...(/\b(NaN|undefined|Infinity)\b|\[object/.exec(all) ?? [])
    .slice(0, 1)
    .map((word) => `shows ${word}`),
  ...(/\d\.\d{6,}/.exec(all) ?? []).map((word) => `not rounded: ${word}`),
];

const use = async (page, step, before) => {
  for (const [label, value] of step.set ?? []) {
    const fault = await page.evaluate(
      ([pattern, next]) => window.page.set(pattern, next),
      [label.source, value],
    );
    if (fault) return { faults: [fault], screen: before };
  }
  for (const [action, argument] of [
    ['setAny', step.setAny],
    ['click', step.click?.source],
  ]) {
    if (!argument) continue;
    const fault = await page.evaluate(
      ([name, value]) => window.page[name](value),
      [action, argument],
    );
    if (fault) return { faults: [fault], screen: before };
  }
  const screen = await page.evaluate(() => window.page.read());
  const faults = compare(step.see ?? {}, screen, screen.visible);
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

const check = async (page, request, reply, shot) => {
  const code = codeOf(reply);
  if (!request.ui) return code === undefined ? [] : ['a UI nobody needs'];
  if (code === undefined) return ['no UI'];

  await page.evaluate((source) => window.page.show(source), code);
  const isPlotted = await page
    .waitForFunction(arePlotted, undefined, { timeout: 5000 })
    .then(
      () => true,
      () => false,
    );
  if (shots) await page.screenshot({ path: shot, fullPage: true });
  let screen = await page.evaluate(() => window.page.read());
  if (!screen.all.trim() && screen.charts.length === 0) {
    return ['nothing drawn', ...blemishes(screen)];
  }
  // Facts may also be told in the text around the UI.
  const isDisplay = /^[de]/.test(request.id);
  const text = isDisplay ? `${screen.all} ${proseOf(reply)}` : screen.all;
  const faults = compare(request.see ?? {}, screen, text);
  for (const [i, step] of (request.steps ?? []).entries()) {
    const result = await use(page, step, screen);
    faults.push(...result.faults.map((fault) => `step ${i + 1}: ${fault}`));
    screen = result.screen;
  }
  if (!isPlotted) faults.push('a chart stays empty');
  return [...faults, ...blemishes(screen)];
};

const { server, url } = await serve({
  '/': { entry: `${here}/page.tsx`, style: 'width:760px' },
});
const browser = await chromium.launch();
const byId = new Map(requests.map((request) => [request.id, request]));
let good = true;

for (const name of names) {
  const folder = path.join(here, 'results', name);
  if (shots) mkdirSync(path.join(folder, 'shots'), { recursive: true });
  const queue = readdirSync(folder)
    .filter((file) => file.endsWith('.json') && file !== 'scores.json')
    .map((file) => path.parse(file).name)
    .filter((id) => byId.has(id));
  const missing = requests.length - queue.length;
  const results = [];

  const work = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      const page = await browser.newPage({
        viewport: { width: 800, height: 900 },
      });
      const file = path.join(folder, `${id}.json`);
      const { reply, usage, ms } = JSON.parse(readFileSync(file, 'utf8'));
      const shot = path.join(folder, 'shots', `${id}.png`);
      let faults;
      try {
        await page.goto(url);
        await page.waitForFunction(() => window.page);
        faults = await check(page, byId.get(id), reply, shot);
      } catch (error) {
        faults = [`the check failed: ${error.message.slice(0, 200)}`];
      }
      results.push({ id, faults, ms, tokens: usage?.completion_tokens });
      await page.close();
    }
  };
  await Promise.all(Array.from({ length: 6 }, work));

  results.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  writeFileSync(
    path.join(folder, 'scores.json'),
    `${JSON.stringify(results, null, 2)}\n`,
  );
  const count = (ui) => {
    const all = results.filter(({ id }) => byId.get(id).ui === ui);
    return [all.filter(({ faults }) => faults.length === 0).length, all.length];
  };
  const [uis, uiCount] = count(true);
  const [plain, plainCount] = count(false);
  const middle = (key) =>
    results.map((result) => result[key]).sort((a, b) => a - b)[
      results.length >> 1
    ];
  console.log(
    `${name}: UI ${uis}/${uiCount}, text only ${plain}/${plainCount}` +
      `, median ${middle('ms')} ms and ${middle('tokens')} tokens` +
      (missing > 0 ? `, ${missing} replies missing` : ''),
  );
  for (const { id, faults } of results) {
    if (faults.length > 0) console.log(`  ${id}: ${faults.join('; ')}`);
  }
  good &&= missing === 0 && uis >= PASS * uiCount && plain === plainCount;
}

await browser.close();
server.close();
console.log(good ? 'Passed' : 'Not passed');
process.exit(good ? 0 : 1);
