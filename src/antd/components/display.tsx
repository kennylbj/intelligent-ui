import {
  Alert,
  Steps as AntSteps,
  Table as AntTable,
  Tag as AntTag,
  Statistic,
  Typography,
  theme,
} from 'antd';
import type { ReactNode } from 'react';
import {
  oneOf,
  type Props,
  type Reader,
  toList,
  toNumber,
  toPlain,
  toTone,
} from '../read.js';
import { MOST } from '../sizes.js';
import { useReader } from '../useReader.js';
import { Cut, useBlockStyle } from './layout.js';

/** Line breaks in a text of the program are meant to be seen. */
const LINES = { whiteSpace: 'pre-line' } as const;

export const Stat = ({ label, value, unit, tone }: Props<'Stat'>) => {
  const { toFigure, toLabel } = useReader();
  const { token } = theme.useToken();
  const meaning = toTone(tone);
  const color =
    meaning &&
    {
      info: undefined,
      success: token.colorSuccess,
      warning: token.colorWarning,
      error: token.colorError,
    }[meaning];
  return (
    <Statistic
      title={toLabel(label)}
      // Ant Design cuts decimals off, and puts commas into a year.
      formatter={() => toFigure(value)}
      suffix={toLabel(unit)}
      styles={{ content: { color } }}
      style={{ minWidth: 120, marginInlineEnd: 12 }}
    />
  );
};

export const Note = ({ text, tone, children }: Props<'Note'>) => {
  const { toText } = useReader();
  return (
    <Alert
      type={toTone(tone) ?? 'info'}
      title={<div style={LINES}>{toText(text, children)}</div>}
      showIcon
      style={useBlockStyle()}
    />
  );
};

export const Text = ({ content, muted, children }: Props<'Text'>) => {
  const { toText } = useReader();
  return (
    <Typography.Text type={muted ? 'secondary' : undefined} style={LINES}>
      {toText(content, children)}
    </Typography.Text>
  );
};

const TAG_COLORS = {
  info: 'blue',
  success: 'green',
  warning: 'orange',
  error: 'red',
} as const;

export const Tag = ({ text, color, children }: Props<'Tag'>) => {
  const { toLabel } = useReader();
  const meaning = toTone(color);
  return (
    <AntTag
      color={
        meaning
          ? TAG_COLORS[meaning]
          : oneOf(color, ['green', 'red', 'orange', 'blue', 'default'])
      }
      style={{ alignSelf: 'flex-start', marginInlineEnd: 0 }}
    >
      {toLabel(text, children)}
    </AntTag>
  );
};

interface Line {
  key: number;
  cells: Record<string, unknown>;
}

/** Long texts wrap, in a table that is otherwise as wide as it needs to be. */
const CELL = { ...LINES, maxWidth: 240, minWidth: '100%' };

/**
 * One column for each field. An element in a field that two columns show would
 * be drawn twice, and tables inside of tables many times over.
 */
const readColumns = (
  columns: unknown,
  areLists: boolean,
  { toCell, toLabel }: Reader,
) => {
  const byField = new Map<string, ReactNode>();
  toList(columns, MOST.columns).forEach((column, i) => {
    // Some programs write columns for Ant Design, or only their names.
    const { key, dataIndex, title } =
      column !== null && typeof column === 'object'
        ? (column as Record<string, unknown>)
        : { key: areLists ? i : column, title: column };
    const field = toPlain(dataIndex ?? key ?? i);
    if (!byField.has(field)) byField.set(field, toLabel(title ?? field));
  });
  const most = Math.min(MOST.cell, MOST.line / byField.size);
  return [...byField].map(([field, title]) => ({
    key: field,
    title: <div style={CELL}>{title}</div>,
    render: (_: unknown, { cells }: Line) => (
      <div style={CELL}>{toCell(cells[field], most)}</div>
    ),
  }));
};

export const Table = ({ columns, rows }: Props<'Table'>) => {
  const reader = useReader();
  const lines: Line[] = toList(rows).map((cells, key) => ({
    key,
    cells: (cells ?? {}) as Record<string, unknown>,
  }));
  return (
    <AntTable<Line>
      size="small"
      style={useBlockStyle()}
      scroll={{ x: 'max-content' }}
      pagination={lines.length > MOST.rows && { pageSize: MOST.rows }}
      dataSource={lines}
      columns={readColumns(columns, Array.isArray(lines[0]?.cells), reader)}
    />
  );
};

export const Steps = ({ items, current }: Props<'Steps'>) => {
  const { toCell, toLabel } = useReader();
  return (
    <>
      <AntSteps
        orientation="vertical"
        size="small"
        styles={{ itemContent: LINES }}
        current={toNumber(current) ?? 0}
        items={toList(items, MOST.steps).map((item) => {
          const { title, description } =
            item !== null && typeof item === 'object'
              ? (item as Record<string, unknown>)
              : { title: item };
          return {
            title: toLabel(title),
            content: toCell(description ?? ''),
          };
        })}
      />
      <Cut
        shown={Math.min(toList(items).length, MOST.steps)}
        all={toList(items).length}
      />
    </>
  );
};
