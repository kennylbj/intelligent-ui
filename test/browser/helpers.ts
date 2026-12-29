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

/** The markup and the pixels of the charts, without generated ids. */
export const look = (page: Page): Promise<string> =>
  page.evaluate(async () => {
    const GENERATED =
      /^(id|for|name|_echarts_instance_|data-node-key|aria-(controls|labelledby|owns|activedescendant))$/;
    // Of `useId` in all versions of React that we support, also as Ant Design
    // writes them. Those of a picture get the number of the UI in front.
    const ID = /_r_\w+_|css-var-r\w+|\u00abr\w+\u00bb|:r\w+:/g;
    const SCOPE = /url\(#ui\d+-/g;
    // The sandbox adds what a colour of the theme is without a theme.
    const USUAL = /var\((--ui-\w+), #\w+\)/g;
    // The last digits of a sine differ between QuickJS and the browser.
    const LONG = /\d+\.\d{7,}/g;
    const box = () => document.querySelector('#ui [data-intelligent-ui]');
    const read = () => {
      const copy = box()?.cloneNode(true) as HTMLElement;
      const live = box()?.querySelectorAll('canvas') ?? [];
      copy.querySelectorAll('canvas').forEach((canvas, i) => {
        canvas.replaceWith(live[i]?.toDataURL() ?? '');
      });
      // The sandbox fits a picture into its place, and shows what is clickable.
      for (const picture of copy.querySelectorAll('svg[viewBox]')) {
        picture.removeAttribute('style');
        picture.removeAttribute('data-on-white');
        for (const shape of picture.querySelectorAll('[cursor]')) {
          shape.removeAttribute('cursor');
        }
      }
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
      return copy.innerHTML
        .replaceAll('><', '>\n<')
        .replace(USUAL, 'var($1)')
        .replace(ID, 'id')
        .replace(SCOPE, 'url(#')
        .replace(LONG, (number) => Number(number).toFixed(6));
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
