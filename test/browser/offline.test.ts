import { expect, test } from '@playwright/test';
import { app, Sandbox } from './helpers.js';

/** A page that was open while a new version was deployed. */
test('a chart says when ECharts is gone', async ({ page }) => {
  const reported: string[] = [];
  page.on('pageerror', (error) => reported.push(error.message));
  const sandbox = new Sandbox(page);
  await sandbox.open();
  await page.route(/\/pages\//, (route) => route.abort());
  await sandbox.show(
    app(
      `<Text content="a text" /><Chart type="bar" data={[{ n: 'x', v: 1 }]} x="n" y={['v']} />`,
    ),
  );
  await expect(sandbox.ui).toContainText('a text');
  await expect(sandbox.ui).toContainText('\u5237\u65b0');
  expect(reported).toHaveLength(1);
});
