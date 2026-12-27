import { defineConfig } from '@playwright/test';

const port = Number(process.env.PORT ?? 4870);

export default defineConfig({
  testDir: 'test/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'line',
  use: { baseURL: `http://127.0.0.1:${port}`, trace: 'retain-on-failure' },
  webServer: {
    command: `node test/browser/serve.mjs ${port}`,
    port,
    reuseExistingServer: false,
  },
});
