import { Tabs as TabBar, Typography } from 'antd';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useDraft } from '../../kit/useDraft.js';
import { Box } from '../look.js';
import { type Props, toPlain } from '../read.js';
import { MOST } from '../sizes.js';
import { useReader } from '../useReader.js';

// Marked as pure, so that a bundle holds only the components it uses.
/** What a component stands in. An app may use one without a `Stack`. */
const Around = /* @__PURE__ */ createContext<'column' | 'row' | null>(null);

/** Something small, which has a line of its own in a column. */
export const Line = ({ children }: { children: ReactNode }) =>
  useContext(Around) === 'column' ? (
    <div className="iui-block">{children}</div>
  ) : (
    children
  );

/** Around elements that stand in a text or in a cell, and in no column. */
export const Inside = ({ children }: { children: ReactNode }) => (
  <Around.Provider value={null}>{children}</Around.Provider>
);

/** Figures begin a new line below fields, and fields below figures. */
export const Break = ({ to }: { to: 'figures' | 'fields' }) =>
  useContext(Around) === 'column' && (
    <i className={`iui-break iui-to-${to}`} aria-hidden="true" />
  );

/** Tells the reader when a component draws only the beginning of its data. */
export const Cut = ({ shown, all }: { shown: number; all: number }) => {
  const { words } = useReader();
  return (
    shown < all && (
      <Typography.Text type="secondary">
        {words.cut(shown, all)}
      </Typography.Text>
    )
  );
};

const Column = ({ children }: { children?: ReactNode }) => (
  <Around.Provider value="column">
    <Box className="iui-block iui-col">{children}</Box>
  </Around.Provider>
);

export const Stack = ({ direction, row, children }: Props<'Stack'>) =>
  row || direction === 'row' ? (
    <Around.Provider value="row">
      <Box className="iui-block iui-row">{children}</Box>
    </Around.Provider>
  ) : (
    <Column>{children}</Column>
  );

/** A title above its content. In a row, a panel beside others. */
export const Section = ({ title, children }: Props<'Section'>) => {
  const { toLabel } = useReader();
  const name = toLabel(title);
  return (
    <Box className="iui-block iui-section">
      {name && <div className="iui-title">{name}</div>}
      <Column>{children}</Column>
    </Box>
  );
};

interface Tab {
  id: string;
  /** What `Tabs` uses to name this tab. */
  value: string;
  label: ReactNode;
  element: HTMLElement;
}

const TabsContext = /* @__PURE__ */ createContext<{
  active: string | undefined;
  add: (tab: Tab) => () => void;
} | null>(null);

const byPosition = (a: Tab, b: Tab) =>
  a.element.compareDocumentPosition(b.element) &
  Node.DOCUMENT_POSITION_FOLLOWING
    ? -1
    : 1;

/** The tabs report themselves, so they can sit inside other components. */
export const Tabs = ({ value, onChange, children }: Props<'Tabs'>) => {
  const [registered, setRegistered] = useState(new Map<string, Tab>());
  const tabs = useMemo(
    () => [...registered.values()].sort(byPosition).slice(0, MOST.tabs),
    [registered],
  );
  const [chosen, choose] = useState<string>();
  const [wanted, send] = useDraft(value, onChange);

  const add = useCallback((tab: Tab) => {
    setRegistered((now) => new Map(now).set(tab.id, tab));
    return () =>
      setRegistered((now) => {
        const left = new Map(now);
        left.delete(tab.id);
        return left;
      });
  }, []);

  const name = toPlain(wanted);
  const active = (
    tabs.find((tab) =>
      wanted === undefined ? tab.id === chosen : tab.value === name,
    ) ?? tabs[0]
  )?.id;
  const context = useMemo(() => ({ active, add }), [active, add]);

  return (
    <TabsContext.Provider value={context}>
      <Box className="iui-block">
        <TabBar
          size="small"
          items={tabs.map(({ id, label }) => ({ key: id, label }))}
          activeKey={active}
          onChange={(id) => {
            choose(id);
            const tab = tabs.find((item) => item.id === id);
            if (tab && value !== undefined) send(tab.value);
          }}
        />
        {children}
        <Cut shown={tabs.length} all={registered.size} />
      </Box>
    </TabsContext.Provider>
  );
};

export const TabItem = ({ label, value, children }: Props<'TabItem'>) => {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const tabs = useContext(TabsContext);
  const add = tabs?.add;
  const { toLabel } = useReader();
  const name = toPlain(value ?? label);

  useEffect(() => {
    if (!add || !box.current) return;
    return add({
      id,
      value: name,
      label: toLabel(label, ' '),
      element: box.current,
    });
  }, [add, id, name, label, toLabel]);

  return (
    <div
      ref={box}
      role="tabpanel"
      style={{ display: !tabs || tabs.active === id ? 'block' : 'none' }}
    >
      <Column>{children}</Column>
    </div>
  );
};
