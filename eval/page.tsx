// Draws a reply the way a chat does, and lets the checker use it.
import { antdKit } from '@kennylbj/intelligent-ui/antd';
import type { Kit } from '@kennylbj/intelligent-ui/kit';
import { IntelligentUI } from '@kennylbj/intelligent-ui/react';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import {
  type ComponentType,
  createElement,
  useEffect,
  useId,
  useState,
} from 'react';
import { createRoot } from 'react-dom/client';

interface Input {
  kind: string;
  label: string;
  value: unknown;
  options: unknown[];
  min: number;
  max: number;
  set: (value: unknown) => unknown;
}

const inputs = new Map<string, Input>();
const charts = new Map<
  string,
  { type: string; y: string[]; data: Record<string, unknown>[] }
>();
const asks: string[] = [];
const errors: string[] = [];

const INPUTS: Record<string, string> = {
  Slider: 'number',
  NumberInput: 'number',
  Select: 'select',
  Switch: 'boolean',
  Checkbox: 'boolean',
  TextInput: 'text',
};

/** Components that show figures of the program. */
const FIGURES = ['Chart', 'Stat', 'Progress'];

/** Words of a component that aren't in the page, or not yet. */
const drawn = new Map<string, string[]>();

/** Draws the real component and remembers how to use it. */
const watched = (name: string, Real: ComponentType<any>) => {
  const kind = INPUTS[name];
  if (!kind && !FIGURES.includes(name)) return Real;
  return (props: any) => {
    const id = useId();
    useEffect(() => {
      if (kind) {
        const options = Array.isArray(props.options) ? props.options : [];
        const names = options.map((option: any) => option?.label ?? option);
        drawn.set(id, [...names, props.placeholder ?? ''].map(String));
        inputs.set(id, {
          kind,
          label: String(props.label ?? ''),
          value: props.value,
          options,
          min: Number(props.min ?? Number.NEGATIVE_INFINITY),
          max: Number(props.max ?? Number.POSITIVE_INFINITY),
          set: (value) => props.onChange?.(value),
        });
      } else if (name === 'Chart') {
        const y = [props.y].flat().map(String);
        const rows = Array.isArray(props.data) ? props.data : [];
        const data = rows.map((row: any) =>
          Object.fromEntries(y.map((key) => [key, row?.[key]])),
        );
        charts.set(id, { type: String(props.type), y, data });
        const names = rows.map((row: any) => row?.[props.x]);
        drawn.set(id, [...names, ...y, props.unit ?? ''].map(String));
      } else if (props.value === null) {
        // What the sandbox makes of NaN. The component shows a dash.
        errors.push(`${props.label} is not a number`);
      }
    });
    useEffect(
      () => () => {
        inputs.delete(id);
        charts.delete(id);
        drawn.delete(id);
      },
      [id],
    );
    return createElement(Real, props);
  };
};

const kit: Kit = {
  ...antdKit,
  components: Object.fromEntries(
    Object.entries(antdKit.components).map(([name, Real]) => [
      name,
      watched(name, Real as ComponentType<any>),
    ]),
  ),
};

const box = document.getElementById('root') as HTMLElement;

/** Resolves when the page has stopped changing. */
const settle = async () => {
  let last = '';
  let steady = 0;
  for (let i = 0; i < 200 && steady < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 16));
    const now = box.innerHTML;
    steady = now === last && !now.includes('data-waiting') ? steady + 1 : 0;
    last = now;
  }
};

/**
 * Letters to compare. Some patterns take quadratic time, and they run outside
 * the browser, where nothing could stop them.
 */
const MOST = 20_000;

/** The texts on screen, piece by piece. */
const texts = (hidden: boolean, chosen = true): string[] => {
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const all: string[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement as HTMLElement;
    if (parent.closest('[aria-hidden="true"]')) continue;
    if (!chosen && parent.closest('.ant-select, .ant-segmented')) continue;
    if (hidden || parent.checkVisibility()) all.push(node.nodeValue ?? '');
  }
  return all;
};

const leaves = (parent: Element): HTMLElement[] =>
  [...parent.querySelectorAll<HTMLElement>('*')].filter(
    (element) => element.children.length === 0,
  );

/** The number of items behind a choice, in brackets of either width. */
const COUNT = /\s*[(\uff08]?\s*\d+\s*[)\uff09]?$/;

/** For a choice made of buttons: uses those beside the label. */
const press = async (label: RegExp, value: string): Promise<string | null> => {
  let row: Element | null | undefined = leaves(box).find((element) =>
    label.test(element.textContent ?? ''),
  );
  while (row && !row.querySelector('button')) row = row.parentElement;
  const buttons = [...(row?.querySelectorAll('button') ?? [])];
  // With or without a count behind it, or as the end of `set to done`.
  const names = buttons.map(
    (button) => button.textContent?.replace(COUNT, '') ?? '',
  );
  const exact = names.indexOf(value);
  const at = exact < 0 ? names.findIndex((n) => n.endsWith(value)) : exact;
  if (at >= 0) {
    buttons[at]?.click();
    await settle();
    return null;
  }
  if (!row || buttons.length !== 1) return `no input for ${label.source}`;
  // A single button that goes from one value to the next.
  for (let i = 0; i < 5; i++) {
    buttons[0]?.click();
    await settle();
    if (leaves(row).some((element) => element.textContent === value)) {
      return null;
    }
  }
  return `no button leads to ${value}`;
};

const page = {
  read: () => ({
    all: texts(true).join(' ').slice(0, MOST),
    parts: [...texts(true), ...[...drawn.values()].flat()].slice(0, MOST),
    visible: texts(false).join(' ').slice(0, MOST),
    // Without what the user chose, which is no answer of the program.
    pieces: texts(false, false),
    rows: [...box.querySelectorAll('tbody tr:not([aria-hidden])')].map(
      (row) => row.textContent ?? '',
    ),
    tables: [...box.querySelectorAll('tbody, ol, ul')].map(
      (table) => table.textContent ?? '',
    ),
    // Null without steps, and empty when all of them are done.
    current: box.querySelector('.ant-steps')
      ? (box.querySelector('.ant-steps-item-active')?.textContent ?? '')
      : null,
    charts: [...charts.values()],
    tabs: box.querySelectorAll('[role="tabpanel"]').length,
    /** What the program drew, without the icons of the components. */
    picture: [...box.querySelectorAll('svg[viewBox]')]
      .filter((svg) => !svg.closest('.anticon, button, .ant-steps, .ant-empty'))
      .map((svg) => svg.innerHTML)
      .join(''),
    values: [...inputs.values()].map(({ label, value }) => [label, value]),
    asks: [...asks],
    errors: [...errors],
  }),

  /** Sets the first input whose label matches. Returns what went wrong. */
  set: async (pattern: string, value: unknown): Promise<string | null> => {
    const label = new RegExp(pattern, 'i');
    const all = [...inputs.values()];
    let input = all.find((item) => label.test(item.label));
    if (!input && typeof value === 'string') {
      const tab = [...box.querySelectorAll<HTMLElement>('[role="tab"]')].find(
        (item) => item.textContent?.includes(value),
      );
      if (tab) {
        tab.click();
        await settle();
        return null;
      }
      return press(label, value);
    }
    if (!input && typeof value === 'number') {
      const numbers = all.filter(({ kind }) => kind === 'number');
      const same = new Set(numbers.map((item) => item.value)).size === 1;
      if (same) input = numbers[0];
    }
    if (!input) return `no input for ${pattern}`;
    let next = value;
    if (typeof value === 'number') {
      next = Math.min(Math.max(value, input.min), input.max);
    }
    if (input.kind === 'select') {
      // The program chose the values; the request only knows the words.
      const option = input.options.find((item: any) =>
        [item?.value, item?.label, item].some(
          (word) =>
            typeof word !== 'object' &&
            String(word).toLowerCase().includes(String(value).toLowerCase()),
        ),
      ) as any;
      if (option === undefined) return `no option ${value} in ${input.label}`;
      next = option?.value ?? option;
    }
    await input.set(next);
    await settle();
    return null;
  },

  /** Chooses another option in the first input of a kind. */
  setAny: async (kind: string): Promise<string | null> => {
    const input = [...inputs.values()].find((item) => item.kind === kind);
    const option = input?.options.find(
      (item: any) => ![input.value, ''].includes(item?.value ?? item),
    ) as any;
    if (!input || !option) return `no ${kind} to change`;
    await input.set(option.value ?? option);
    await settle();
    return null;
  },

  click: async (pattern: string): Promise<string | null> => {
    const label = new RegExp(pattern, 'i');
    const button = [...box.querySelectorAll('button')].find(
      (item) =>
        item.checkVisibility() &&
        label.test((item.textContent ?? '').replace(/\s/g, '')),
    );
    if (!button) return `no button ${pattern}`;
    if (button.disabled) return `the button ${pattern} is disabled`;
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 60));
    await settle();
    return null;
  },

  show: (_source: string, _language: string): Promise<void> =>
    Promise.resolve(),
};
export type EvalPage = typeof page;

const App = () => {
  const [shown, show] = useState({ source: '', language: '', turn: 0 });
  useEffect(() => {
    page.show = async (source, language) => {
      asks.length = 0;
      errors.length = 0;
      show(({ turn }) => ({ source, language, turn: turn + 1 }));
      await settle();
    };
    Object.assign(window, { page });
  }, []);
  if (!shown.source) return null;
  return (
    <ConfigProvider
      locale={shown.language === 'zh' ? zhCN : undefined}
      theme={{ token: { motion: false } }}
    >
      <IntelligentUI
        key={shown.turn}
        kit={kit}
        source={shown.source}
        onAsk={(text) => asks.push(text)}
        onError={({ code, message }) => errors.push(`${code}: ${message}`)}
        placeholder={<i data-waiting="" />}
      />
    </ConfigProvider>
  );
};

createRoot(box).render(<App />);
