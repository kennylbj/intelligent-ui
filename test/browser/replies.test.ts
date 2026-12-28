import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import type { Locator } from '@playwright/test';
import { expect, look, test } from './helpers.js';

const replies = readdirSync('fixtures/replies').map((name) => ({
  name,
  source: readFileSync(`fixtures/replies/${name}`, 'utf8'),
}));

const PARTS = 12;

/*
 * The comparison with a direct run can't notice a component that lost a prop,
 * because both use the components of today. So the text of every reply is kept
 * too, one line for each piece of it.
 */
const TEXTS = 'fixtures/texts';
const isRecording = process.env.RECORD_TEXTS === '1';
/** How a number is written is up to the components: 1200 may become 1,200. */
const withoutCommas = (text: string) =>
  text.replace(/\d{1,3}(,\d{3})+(?!\d)/g, (number) =>
    number.replaceAll(',', ''),
  );

const isDifferentEveryTime = /new Date\(\)|Date\.now|Math\.random/;

const checkText = async (name: string, source: string, ui: Locator) => {
  if (isDifferentEveryTime.test(source)) return;
  const file = `${TEXTS}/${name.replace(/\.jsx$/, '.txt')}`;
  const text = await ui.evaluate((element) => {
    const lines: string[] = [];
    const walk = (node: Node) => {
      if (node instanceof HTMLElement && node.dataset.chart) {
        lines.push(node.ariaLabel ?? '');
      } else if (node instanceof HTMLInputElement && node.type === 'radio') {
        // Its text is beside it.
      } else if (node instanceof HTMLInputElement) {
        lines.push(`[${node.value || node.placeholder}]`);
      } else if (node instanceof Text) {
        lines.push(node.data);
      } else if (node instanceof Element && node.ariaHidden === 'true') {
        // A copy for measuring, or an icon.
      } else {
        node.childNodes.forEach(walk);
      }
    };
    walk(element);
    const words = lines.map((line) => line.replace(/\s+/g, ' ').trim());
    return `${words.filter(Boolean).join('\n')}\n`;
  });
  if (isRecording && !existsSync(file)) {
    mkdirSync(TEXTS, { recursive: true });
    writeFileSync(file, text);
  }
  expect(withoutCommas(text), name).toBe(
    withoutCommas(readFileSync(file, 'utf8')),
  );
};

test('there are replies to draw', () => {
  expect(replies.length).toBeGreaterThan(150);
});

for (let part = 0; part < PARTS; part++) {
  test(`recorded replies look as if they ran directly, part ${part + 1}`, async ({
    sandbox,
    context,
  }) => {
    test.setTimeout(120_000);
    const direct = await context.newPage();
    await direct.goto('/direct');
    await direct.waitForFunction(() => 'show' in window);

    for (const { name, source } of replies.filter(
      (_, i) => i % PARTS === part,
    )) {
      const inSandbox = async () => {
        await sandbox.show(source);
        await expect(sandbox.ui.getByText('loading'), name).toHaveCount(0);
        expect(await sandbox.errors(), name).toEqual([]);
        const markup = await look(sandbox.page);
        await checkText(name, source, sandbox.ui);
        return markup;
      };
      const inPage = async () => {
        await direct.evaluate((code) => (window as any).show(code), source);
        return look(direct);
      };
      const [got, wanted] = await Promise.all([inSandbox(), inPage()]);
      expect(got, name).toBe(wanted);
    }
  });
}
