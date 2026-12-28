// Pictures of recorded replies, for looking at a change of the components.
// Run `pnpm build` first.
//
//   node scripts/looks.mjs <name>            draws them into looks/<name>/
//   node scripts/looks.mjs <before> <after>  draws <after>, and compares both
//
// The pictures of <before> have to be there: draw them before the change.
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { CJK } from './cjk.mjs';
import { serve } from './serve.mjs';

const root = path.resolve(import.meta.dirname, '..');
const names = process.argv.slice(2);
const name = names.at(-1);
if (!name || names.length > 2 || names.some((some) => !/^[\w-]+$/.test(some))) {
  console.error('Give the name of the pictures, or two names to compare.');
  process.exit(1);
}

/** Calculators, tables, charts, forms, steps, tabs and moving pictures. */
const REPLIES =
  'c2-1 c4-1 c5-1 c6-1 c8-1 d1-1 d3-1 d5-1 d6-1 d8-1 e1-1 e3-1 en1-2 en3-1 en4-2 en6-1 en8-2 en9-1 en11-1 en17-1 en19-1 h4-1 m4-1 v2-2'.split(
    ' ',
  );
const LOOKS = [
  { look: 'light', width: 720 },
  { look: 'dark', width: 720, dark: true },
  { look: 'phone', width: 390 },
];

const folder = path.join(root, 'looks', name);
mkdirSync(folder, { recursive: true });

const { server, url } = await serve({
  '/': { entry: `${root}/playground/shot.tsx` },
});
const browser = await chromium.launch();

const draw = async ({ reply, look, width, dark = false }) => {
  const page = await browser.newPage({
    viewport: { width, height: 1000 },
    deviceScaleFactor: 1.5,
  });
  const file = `${root}/fixtures/replies/${reply}.jsx`;
  const source = readFileSync(file, 'utf8');
  await page.goto(url);
  await page.waitForFunction(() => window.show);
  await page.evaluate((shot) => window.show(shot), {
    source,
    dark,
    chinese: CJK.test(source),
  });
  await page.locator('[data-intelligent-ui] *').first().waitFor();
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-chart]')].every(
      (chart) => chart.clientWidth === 0 || chart.querySelector('canvas'),
    ),
  );
  await page.waitForTimeout(300);
  await page
    .locator('#shot')
    .screenshot({ path: path.join(folder, `${reply}-${look}.png`) });
  await page.close();
};

const queue = LOOKS.flatMap((look) =>
  REPLIES.map((reply) => ({ reply, ...look })),
);
const work = async () => {
  for (let shot = queue.shift(); shot; shot = queue.shift()) await draw(shot);
};
await Promise.all(Array.from({ length: 5 }, work));
await browser.close();
server.close();
console.log(path.relative(process.cwd(), folder));

const [before, after] = names;
if (after) {
  const picture = (of, file) =>
    existsSync(path.join(root, 'looks', of, file))
      ? `<img src="${of}/${file}" loading="lazy">`
      : '<i>none</i>';
  const pairs = readdirSync(folder)
    .filter((file) => file.endsWith('.png'))
    .map(
      (file) =>
        `<h2>${file}</h2><div>${picture(before, file)}${picture(after, file)}</div>`,
    );
  const page = path.join(root, 'looks', `${before}-${after}.html`);
  writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><title>${before}, ${after}</title><style>body{font:14px sans-serif}div{display:flex;gap:16px;align-items:flex-start}img{width:49%}</style>${pairs.join('')}`,
  );
  console.log(path.relative(process.cwd(), page));
}
