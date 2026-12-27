// Draws the saved replies in a browser, uses them, and compares what they
// show with what the requests expect. Run `pnpm build` first.
//
//   pnpm eval:check <name> [name...] [--shots]
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { serve } from '../scripts/serve.mjs';
import { judge } from './judge.mjs';
import { requests } from './requests/zh.mjs';

const PASS = 0.95;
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
      const shot = shots && path.join(folder, 'shots', `${id}.png`);
      let faults;
      try {
        await page.goto(url);
        faults = await judge(page, byId.get(id), reply, shot);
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
