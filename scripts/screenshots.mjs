// Takes the screenshots of the README, of UIs that a model wrote. Run
// `pnpm build` first.
//
//   node scripts/screenshots.mjs [name ...]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { requests } from '../eval/requests/index.mjs';
import { serve } from './serve.mjs';

const root = path.resolve(import.meta.dirname, '..');

/** Names of the pictures, with a recorded reply and what the user does. */
const SHOTS = [
  {
    name: 'rocket',
    reply: 'en17-1',
    use: async (page) => {
      await page.getByRole('button', { name: 'Ignite' }).click();
      await page.waitForTimeout(6000);
    },
  },
  { name: 'calculator', reply: 'en1-2' },
  { name: 'comparison', reply: 'en4-2' },
  {
    name: 'filter',
    reply: 'en6-1',
    use: async (page) => {
      await page.getByRole('combobox').click();
      await page.locator('.ant-select-item', { hasText: 'Sales' }).click();
    },
  },
  {
    name: 'form',
    reply: 'en8-2',
    use: (page) => page.getByLabel('Reason').fill('Family visit'),
  },
  { name: 'sliders-dark', reply: 'en9-1', dark: true },
];

const names = process.argv.slice(2);
const wanted = SHOTS.filter(
  ({ name }) => names.length === 0 || names.includes(name),
);

const { server, url } = await serve({
  '/': { entry: `${root}/playground/shot.tsx`, style: 'width:680px' },
});
const browser = await chromium.launch();
await Promise.all(
  wanted.map(async ({ name, reply, use, dark = false }) => {
    const page = await browser.newPage({
      viewport: { width: 720, height: 1000 },
      deviceScaleFactor: 2,
    });
    await page.goto(url);
    const { ask } = requests.find(({ id }) => id === reply.split('-')[0]);
    const file = `${root}/fixtures/replies/${reply}.jsx`;
    const source = readFileSync(file, 'utf8');
    await page.waitForFunction(() => window.show);
    await page.evaluate((shot) => window.show(shot), { ask, source, dark });
    await page.locator('[data-intelligent-ui]').waitFor();
    await page.waitForFunction(() =>
      [...document.querySelectorAll('[data-chart]')].every((chart) =>
        chart.querySelector('canvas'),
      ),
    );
    await use?.(page);
    // No cursor in a field, and no list that is still closing.
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForTimeout(500);
    const target = `${root}/docs/images/${name}.png`;
    await page.locator('#shot').screenshot({ path: target });
    console.log(path.relative(root, target));
  }),
);
await browser.close();
server.close();
