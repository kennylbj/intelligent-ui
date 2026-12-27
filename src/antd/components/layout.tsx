import { Card, Flex, Tabs as TabBar } from 'antd';
import {
  type CSSProperties,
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
import { type Props, toNode, toText } from '../read.js';

const GAP = 12;

const InRow = createContext(false);

/** The size of a block: the whole width, or a fair share of a row. */
export const useBlockStyle = (): CSSProperties =>
  useContext(InRow) ? { flex: '1 1 240px', minWidth: 0 } : { width: '100%' };

/** In a row, a button lines up with the fields and not with their labels. */
export const useButtonAlign = (): 'flex-end' | 'flex-start' =>
  useContext(InRow) ? 'flex-end' : 'flex-start';

const Column = ({ children }: { children?: ReactNode }) => (
  <InRow.Provider value={false}>
    <Flex vertical gap={GAP}>
      {children}
    </Flex>
  </InRow.Provider>
);

export const Stack = ({ direction, row, children }: Props<'Stack'>) => {
  const inRow = Boolean(row) || direction === 'row';
  const style = useBlockStyle();
  return (
    <InRow.Provider value={inRow}>
      <Flex vertical={!inRow} wrap={inRow} gap={GAP} style={style}>
        {children}
      </Flex>
    </InRow.Provider>
  );
};

export const Section = ({ title, children }: Props<'Section'>) => {
  const style = useBlockStyle();
  return (
    <Card size="small" title={toText(title)} style={style}>
      <Column>{children}</Column>
    </Card>
  );
};

interface Tab {
  id: string;
  /** What `Tabs` uses to name this tab. */
  value: string;
  label: ReactNode;
  element: HTMLElement;
}

const TabsContext = createContext<{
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
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [chosen, choose] = useState<string>();
  const [wanted, send] = useDraft(value, onChange);

  const add = useCallback((tab: Tab) => {
    setTabs((now) =>
      [...now.filter(({ id }) => id !== tab.id), tab].sort(byPosition),
    );
    return () => setTabs((now) => now.filter(({ id }) => id !== tab.id));
  }, []);

  const active = (
    tabs.find((tab) =>
      wanted === undefined ? tab.id === chosen : tab.value === wanted,
    ) ?? tabs[0]
  )?.id;
  const context = useMemo(() => ({ active, add }), [active, add]);

  return (
    <TabsContext.Provider value={context}>
      <div style={useBlockStyle()}>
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
      </div>
    </TabsContext.Provider>
  );
};

export const TabItem = ({ label, value, children }: Props<'TabItem'>) => {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const tabs = useContext(TabsContext);
  const add = tabs?.add;
  const name = String(value ?? label);

  useEffect(() => {
    if (!add || !box.current) return;
    return add({ id, value: name, label: toNode(label), element: box.current });
  }, [add, id, name, label]);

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
