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
  oneOf,
  type Props,
  toCell,
  toLabel,
  toList,
  toNumber,
  toPlain,
  toText,
} from '../read.js';
import { useBlockStyle } from './layout.js';

const PAGE_SIZE = 15;
const MAX_COLUMNS = 50;
const MAX_STEPS = 100;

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

export const Table = ({ columns, rows }: Props<'Table'>) => {
  const lines: Line[] = toList(rows).map((cells, key) => ({
    key,
    cells: (cells ?? {}) as Record<string, unknown>,
  }));
  return (
    <AntTable<Line>
      size="small"
      style={useBlockStyle()}
      scroll={{ x: 'max-content' }}
      pagination={lines.length > PAGE_SIZE && { pageSize: PAGE_SIZE }}
      dataSource={lines}
      columns={toList<Props<'Table'>['columns'][number]>(
        columns,
        MAX_COLUMNS,
      ).map((column, i) => ({
        key: i,
        title: toLabel(column?.title ?? column?.key ?? column),
        render: (_, { cells }) => toCell(cells[column?.key ?? i]),
      }))}
    />
  );
};

export const Steps = ({ items, current }: Props<'Steps'>) => (
  <AntSteps
    orientation="vertical"
    size="small"
    current={toNumber(current) ?? 0}
    items={toList<Props<'Steps'>['items'][number]>(items, MAX_STEPS).map(
      (item) => ({
        title: toLabel(item?.title),
        content: toText(item?.description),
      }),
    )}
  />
);
