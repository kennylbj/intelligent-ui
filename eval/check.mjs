// Draws the saved replies in a browser, uses them, and compares what they
// show with what the requests expect. Run `pnpm build` first.
//
//   pnpm eval:check <name> [name...] [--shots]
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { CJK } from '../scripts/cjk.mjs';
import { serve } from '../scripts/serve.mjs';
import { judge } from './judge.mjs';
import { requests } from './requests/index.mjs';

const PASS = 0.95;
/** Milliseconds for one reply. A reply may hang its page on purpose. */
const TIMEOUT = 60_000;
const here = import.meta.dirname;
const names = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const shots = process.argv.includes('--shots');
if (names.length === 0) {
  console.error('Give the names of the runs to check.');
  process.exit(1);
}

const { server, url } = await serve({
  '/': { entry: `${here}/page.tsx`, style: 'width:760px' },
});
const browser = await chromium.launch();
const byId = new Map(requests.map((request) => [request.id, request]));
let good = true;

/** Replies come from a model: they must not control the terminal. */
const printable = (text) => text.replace(/\p{C}+/gu, ' ');

/** What `judge` says, or that it took too long. */
const judgeInTime = async (page, ...args) => {
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(() => resolve(['took too long']), TIMEOUT);
  });
  const judged = (async () => {
    await page.goto(url);
    return judge(page, ...args);
  })().catch((error) => [`the check failed: ${error.message.slice(0, 200)}`]);
  const faults = await Promise.race([judged, late]);
  clearTimeout(timer);
  return faults;
};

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
      const context = await browser.newContext({
        viewport: { width: 800, height: 900 },
      });
      const page = await context.newPage();
      const file = path.join(folder, `${id}.json`);
      const { reply, usage, ms } = JSON.parse(readFileSync(file, 'utf8'));
      const shot = shots && path.join(folder, 'shots', `${id}.png`);
      const faults = await judgeInTime(page, byId.get(id), reply, shot);
      results.push({ id, faults, ms, tokens: usage?.completion_tokens });
      // A page that hangs may never close. The browser ends it at the end.
      void context.close().catch(() => {});
    }
  };
  await Promise.all(Array.from({ length: 6 }, work));

  results.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  writeFileSync(
    path.join(folder, 'scores.json'),
    `${JSON.stringify(results, null, 2)}\n`,
  );
  const count = (ui, isIn = () => true) => {
    const all = results
      .map(({ id, faults }) => ({ ...byId.get(id), faults }))
      .filter((result) => result.ui === ui && isIn(result));
    return [all.filter(({ faults }) => faults.length === 0).length, all.length];
  };
  const [uis, uiCount] = count(true);
  const [plain, plainCount] = count(false);
  const isChinese = ({ ask }) => CJK.test(ask);
  const each = [
    ['Chinese', isChinese],
    ['English', (result) => !isChinese(result)],
  ].map(([language, isIn]) => `${language} ${count(true, isIn).join('/')}`);
  const middle = (key) =>
    results.map((result) => result[key]).sort((a, b) => a - b)[
      results.length >> 1
    ];
  console.log(
    `${name}: UI ${uis}/${uiCount} (${each.join(', ')}), text only ${plain}/${plainCount}` +
      `, median ${middle('ms')} ms and ${middle('tokens')} tokens` +
      (missing > 0 ? `, ${missing} replies missing` : ''),
  );
  for (const { id, faults } of results) {
    if (faults.length > 0)
      console.log(`  ${id}: ${printable(faults.join('; '))}`);
  }
  good &&= missing === 0 && uis >= PASS * uiCount && plain === plainCount;
}

await browser.close();
server.close();
console.log(good ? 'Passed' : 'Not passed');
process.exit(good ? 0 : 1);
