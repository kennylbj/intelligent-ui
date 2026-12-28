// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { Slider, Table } from '../../src/antd/index.js';
import { zh } from '../../src/antd/locale/zh/text.js';

beforeAll(() => {
  // What jsdom lacks. Versions of Ant Design use the old or the new names.
  const nothing = () => {};
  const matchMedia = () => ({
    addListener: nothing,
    removeListener: nothing,
    addEventListener: nothing,
    removeEventListener: nothing,
  });
  vi.stubGlobal('matchMedia', matchMedia);
  const Observer = class {
    observe = nothing;
    unobserve = nothing;
    disconnect = nothing;
  };
  vi.stubGlobal('ResizeObserver', Observer);
});
afterEach(cleanup);

const show = (locale?: typeof enUS) =>
  render(
    <ConfigProvider locale={locale}>
      <Slider
        label="Weight"
        value={5}
        min={0}
        max={9}
        unit="kg"
        onChange={() => {}}
      />
      <Table columns={[{ key: 'done', title: '' }]} rows={[{ done: true }]} />
    </ConfigProvider>,
  );

test.each([undefined, enUS])(
  'speaks English unless told otherwise',
  (locale) => {
    show(locale);
    expect(screen.getByText('Yes')).toBeTruthy();
    expect(document.querySelector('label')?.textContent).toBe('Weight: 5 kg');
  },
);

test('takes a locale without a name for English', () => {
  show({ Table: { filterConfirm: 'Go' } } as typeof enUS);
  expect(screen.getByText('Yes')).toBeTruthy();
});

test('speaks Chinese where Ant Design does', () => {
  show(zhCN);
  expect(screen.getByText(zh.yes)).toBeTruthy();
  expect(document.querySelector('label')?.textContent).toBe(
    `Weight${zh.colon}5kg`,
  );
});
