// Opens the built page: both UIs must run in the Worker that Vite bundled.
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const server = await preview({ preview: { port: 0 } });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  for (const i of [0, 1]) {
    const ui = page.locator('[data-intelligent-ui]').nth(i);
    await ui.locator('input').fill('consumer');
    await ui.getByText('hello consumer').waitFor({ timeout: 10_000 });
  }
  await page.getByText('<Name>').waitFor({ timeout: 1000 });
  await page.getByText('same guide').waitFor({ timeout: 1000 });
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
