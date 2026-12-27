import {
  Alert,
  Steps as AntSteps,
  Table as AntTable,
  Tag as AntTag,
  Statistic,
  Typography,
  theme,
} from 'antd';
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
} from 'react';
import {
  oneOf,
  type Props,
  toCell,
  toLabel,
  toList,
  toNumber,
  toPlain,
  toText,
} from '../read.js';
import { MOST } from '../sizes.js';
import { useBlockStyle } from './layout.js';

export const Stat = ({ label, value, unit, tone }: Props<'Stat'>) => {
  const { token } = theme.useToken();
  const color = {
    success: token.colorSuccess,
    warning: token.colorWarning,
    danger: token.colorError,
  }[toPlain(tone)];
  const number = typeof value === 'number';
  return (
    <Statistic
      title={toLabel(label)}
      value={number ? value : toPlain(toLabel(value)) || '\u2014'}
      precision={number && !Number.isInteger(value) ? 2 : undefined}
      suffix={toLabel(unit)}
      styles={{ content: { color } }}
      style={{ minWidth: 120, marginInlineEnd: 12 }}
    />
  );
};

export const Note = ({ text, tone, children }: Props<'Note'>) => (
  <Alert
    type={oneOf(tone, ['info', 'success', 'warning', 'error']) ?? 'info'}
    title={toText(text, children)}
    showIcon
    style={useBlockStyle()}
  />
);

export const Text = ({ content, muted, children }: Props<'Text'>) => (
  <Typography.Text type={muted ? 'secondary' : undefined}>
    {toText(content, children)}
  </Typography.Text>
);

export const Tag = ({ text, color, children }: Props<'Tag'>) => (
  <AntTag
    color={oneOf(color, ['green', 'red', 'orange', 'blue', 'default'])}
    style={{ alignSelf: 'flex-start', marginInlineEnd: 0 }}
  >
    {toLabel(text, children)}
  </AntTag>
);

interface Line {
  key: number;
  cells: Record<string, unknown>;
}

/*
 * A table that scrolls draws every title a second time, in a hidden row for
 * measuring. Tables inside of titles would double with every level.
 */
const InHeader = /* @__PURE__ */ createContext(false);
const HeaderCell = (props: ComponentProps<'th'>) => (
  <InHeader value>
    <th {...props} />
  </InHeader>
);
const Title = ({ children }: { children: ReactNode }) =>
  useContext(InHeader) && children;
const TABLE_PARTS = { header: { cell: HeaderCell } };

/**
 * One column for each field. An element in a field that two columns show would
 * be drawn twice, and tables inside of tables many times over.
 */
const readColumns = (columns: unknown) => {
  const byField = new Map<string, ReactNode>();
  toList<Props<'Table'>['columns'][number]>(columns, MOST.columns).forEach(
    (column, i) => {
      const field = toPlain(column?.key ?? i);
      if (byField.has(field)) return;
      byField.set(field, toLabel(column?.title ?? column?.key ?? column));
    },
  );
  return [...byField].map(([field, title]) => ({
    key: field,
    title: <Title>{title}</Title>,
    render: (_: unknown, { cells }: Line) => toCell(cells[field]),
  }));
};

export const Table = ({ columns, rows }: Props<'Table'>) => {
  const lines: Line[] = toList(rows).map((cells, key) => ({
    key,
    cells: (cells ?? {}) as Record<string, unknown>,
  }));
  return (
    // This table may itself be in the title of another one.
    <InHeader value={false}>
      <AntTable<Line>
        size="small"
        components={TABLE_PARTS}
        style={useBlockStyle()}
        scroll={{ x: 'max-content' }}
        pagination={lines.length > MOST.rows && { pageSize: MOST.rows }}
        dataSource={lines}
        columns={readColumns(columns)}
      />
    </InHeader>
  );
};

export const Steps = ({ items, current }: Props<'Steps'>) => (
  <AntSteps
    orientation="vertical"
    size="small"
    current={toNumber(current) ?? 0}
    items={toList<Props<'Steps'>['items'][number]>(items, MOST.steps).map(
      (item) => ({
        title: toLabel(item?.title),
        content: toText(item?.description),
      }),
    )}
  />
);
