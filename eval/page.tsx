// Draws a reply the way a chat does, and lets the checker use it.
import { antdKit } from '@kennylbj/intelligent-ui/antd';
import type { Kit } from '@kennylbj/intelligent-ui/kit';
import { IntelligentUI } from '@kennylbj/intelligent-ui/react';
import { ConfigProvider } from 'antd';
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
  set: (value: unknown) => unknown;
}

const inputs = new Map<string, Input>();
const charts = new Map<string, Record<string, unknown>[]>();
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

/** Draws the real component and remembers how to use it. */
const watched = (name: string, Real: ComponentType<any>) => {
  const kind = INPUTS[name];
  if (!kind && name !== 'Chart') return Real;
  return (props: any) => {
    const id = useId();
    useEffect(() => {
      if (kind) {
        inputs.set(id, {
          kind,
          label: String(props.label ?? ''),
          value: props.value,
          options: Array.isArray(props.options) ? props.options : [],
          set: (value) => props.onChange?.(value),
        });
      } else {
        const keys = [props.y].flat();
        charts.set(
          id,
          (Array.isArray(props.data) ? props.data : []).map((row: any) =>
            Object.fromEntries(keys.map((key) => [key, row?.[key]])),
          ),
        );
      }
    });
    useEffect(
      () => () => {
        inputs.delete(id);
        charts.delete(id);
      },
      [id],
    );
    return createElement(Real, props);
  };
};

const kit: Kit = {
  spec: antdKit.spec,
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

/** The texts on screen, with a space between two elements. */
const texts = (hidden: boolean) => {
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  let all = '';
  let before: Element | null = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement as HTMLElement;
    if (!hidden && !parent.checkVisibility()) continue;
    // Ant Design splits a number into two elements at its decimal point.
    const number = parent.closest('.ant-statistic-content-value');
    all += (number && number === before ? '' : ' ') + node.nodeValue;
    before = number;
  }
  return all;
};

const page = {
  read: () => ({
    all: texts(true),
    visible: texts(false),
    rows: [...box.querySelectorAll('tbody tr.ant-table-row')].map(
      (row) => row.textContent ?? '',
    ),
    charts: [...charts.values()],
    tabs: box.querySelectorAll('[role="tabpanel"]').length,
    values: [...inputs.values()].map(({ label, value }) => [label, value]),
    asks: [...asks],
    errors: [...errors],
  }),

  /** Sets the first input whose label matches. Returns what went wrong. */
  set: async (pattern: string, value: unknown): Promise<string | null> => {
    const label = new RegExp(pattern);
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
    }
    if (!input && typeof value === 'number') {
      const numbers = all.filter(({ kind }) => kind === 'number');
      const same = new Set(numbers.map((item) => item.value)).size === 1;
      if (same) input = numbers[0];
    }
    if (!input) return `no input for ${pattern}`;
    let next = value;
    if (input.kind === 'select') {
      // The program chose the values; the request only knows the words.
      const option = input.options.find((item: any) =>
        [item?.value, item?.label, item].some(
          (word) =>
            typeof word !== 'object' && String(word).includes(String(value)),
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
      (item: any) => item?.value !== input.value && item?.value !== '',
    ) as any;
    if (!input || !option) return `no ${kind} to change`;
    await input.set(option.value);
    await settle();
    return null;
  },

  click: async (pattern: string): Promise<string | null> => {
    const label = new RegExp(pattern);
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

  show: (_source: string): Promise<void> => Promise.resolve(),
};
export type EvalPage = typeof page;

const App = () => {
  const [shown, show] = useState({ source: '', turn: 0 });
  useEffect(() => {
    page.show = async (source) => {
      asks.length = 0;
      errors.length = 0;
      show(({ turn }) => ({ source, turn: turn + 1 }));
      await settle();
    };
    Object.assign(window, { page });
  }, []);
  if (!shown.source) return null;
  return (
    <IntelligentUI
      key={shown.turn}
      kit={kit}
      source={shown.source}
      onAsk={(text) => asks.push(text)}
      onError={({ code, message }) => errors.push(`${code}: ${message}`)}
      placeholder={<i data-waiting="" />}
    />
  );
};

createRoot(box).render(
  <ConfigProvider theme={{ token: { motion: false } }}>
    <App />
  </ConfigProvider>,
);
