import { readdirSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from './helpers.js';

const replies = readdirSync('fixtures/replies').map((name) => ({
  name,
  source: readFileSync(`fixtures/replies/${name}`, 'utf8'),
}));

const PARTS = 12;

/** The markup and the pixels of the charts, without generated ids. */
const look = (page: Page): Promise<string> =>
  page.evaluate(async () => {
    const GENERATED =
      /^(id|for|name|_echarts_instance_|data-node-key|aria-(controls|labelledby|owns|activedescendant))$/;
    const box = () => document.querySelector('#ui [data-intelligent-ui]');
    const read = () => {
      const copy = box()?.cloneNode(true) as HTMLElement;
      const live = box()?.querySelectorAll('canvas') ?? [];
      copy.querySelectorAll('canvas').forEach((canvas, i) => {
        canvas.replaceWith(live[i]?.toDataURL() ?? '');
      });
      // The order of attributes depends on when each one was set.
      for (const element of copy.querySelectorAll('*')) {
        const attributes = [...element.attributes]
          .filter(({ name }) => !GENERATED.test(name))
          .sort((a, b) => (a.name < b.name ? -1 : 1));
        for (const name of element.getAttributeNames()) {
          element.removeAttribute(name);
        }
        for (const { name, value } of attributes) {
          element.setAttribute(name, value);
        }
      }
      return copy.innerHTML.replaceAll('><', '>\n<').replace(/_r_\w+_/g, 'id');
    };
    const isPlotted = (chart: Element) =>
      chart.clientWidth === 0 || chart.querySelector('canvas') !== null;
    const isPlottedEverywhere = () =>
      [...(box()?.querySelectorAll('[data-chart]') ?? [])].every(isPlotted);
    // Tabs and charts need a few frames to settle.
    let last = '';
    let steady = 0;
    for (let i = 0; i < 300 && steady < 4; i++) {
      await new Promise((resolve) => setTimeout(resolve, 16));
      const now = read();
      steady = now === last && isPlottedEverywhere() ? steady + 1 : 0;
      last = now;
    }
    return last;
  });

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
        return look(sandbox.page);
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
