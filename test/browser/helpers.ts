import { test as base, expect, type Page } from '@playwright/test';
import type { SandboxPage, Shown } from './page/sandbox.js';

declare global {
  interface Window {
    host: SandboxPage;
  }
}

export { expect };

/** Shows programs in the sandbox and reads what comes back. */
export class Sandbox {
  readonly page: Page;
  readonly ui;

  constructor(page: Page) {
    this.page = page;
    this.ui = page.locator('#ui');
  }

  async open(): Promise<void> {
    await this.page.goto('/');
    await this.page.waitForFunction(() => window.host);
  }

  showAll(list: Shown[]): Promise<void> {
    return this.page.evaluate((shown) => window.host.show(shown), list);
  }

  /** Shows one program in place of whatever is there. */
  async show(source: string, streaming = false): Promise<void> {
    await this.showAll([]);
    await this.update(source, streaming);
  }

  /** Gives the UI on screen another source. */
  update(source: string, streaming = false): Promise<void> {
    return this.showAll([{ key: 'ui', source, streaming }]);
  }

  asks(): Promise<string[]> {
    return this.page.evaluate(() => window.host.asks);
  }

  errors() {
    return this.page.evaluate(() => window.host.errors);
  }

  /** What was sent to the Workers. */
  sent() {
    return this.page.evaluate(() => window.host.sent.map(({ type }) => type));
  }

  workers() {
    return this.page.evaluate(() => window.host.workers);
  }
}

export const test = base.extend<{ sandbox: Sandbox }>({
  sandbox: async ({ page }, use) => {
    const crashes: string[] = [];
    page.on('pageerror', (error) => crashes.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') crashes.push(message.text());
    });
    const sandbox = new Sandbox(page);
    await sandbox.open();
    await use(sandbox);
    expect(crashes).toEqual([]);
  },
});

/** A program with one component around the given JSX. */
export const app = (jsx: string, before = ''): string =>
  `export default function App() { ${before}; return (<Stack>${jsx}</Stack>); }`;
