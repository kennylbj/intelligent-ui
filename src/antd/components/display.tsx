import {
  Alert,
  Progress as AntProgress,
  Steps as AntSteps,
  Table as AntTable,
  Tag as AntTag,
  ConfigProvider,
  type ThemeConfig,
  Typography,
  theme,
} from 'antd';
import { type ReactNode, useMemo } from 'react';
import { areAmounts, areFigures, groupDigits, splitUnit } from '../figures.js';
import { Box } from '../look.js';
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
import { Break, Cut, Inside, Line as OwnLine } from './layout.js';

/** Line breaks in a text of the program are meant to be seen. */
const LINES = { whiteSpace: 'pre-line' } as const;

/** Units that are a part of the figure, such as 45% and 45\u00b0. */
const SIGN = /^([%\u2030\u00d7\u2103\u2109]|\u00b0[CF]?)$/;

/** What is good or bad, in the colours of the theme. */
const COLORS = {
  info: undefined,
  success: 'var(--ui-good)',
  warning: 'var(--ui-warn)',
  error: 'var(--ui-bad)',
} as const;

/** Figures such as 2025-03-15 or 8 h 30 min, which stay on one line. */
const ON_ONE_LINE = /^[ -~]{1,12}$/;

export const Stat = ({ label, value, unit, tone }: Props<'Stat'>) => {
  const { toFigure, toLabel } = useReader();
  const color = COLORS[toTone(tone) ?? 'info'];
  const [figure, after] = splitUnit(toFigure(value), toPlain(toLabel(unit)));
  return (
    <>
      <Break to="figures" />
      <Box className="iui-stat">
        <div className="iui-label">{toLabel(label)}</div>
        <div className="iui-figure" style={{ color }}>
          <span
            style={{
              whiteSpace: ON_ONE_LINE.test(figure) ? 'nowrap' : undefined,
            }}
          >
            {figure}
          </span>
          {after && (
            <span className={SIGN.test(after) ? 'iui-sign' : 'iui-unit'}>
              {after}
            </span>
          )}
        </div>
      </Box>
    </>
  );
};

export const Progress = (props: Props<'Progress'>) => {
  const { label, unit, tone } = props;
  const { words, toFigure, toLabel } = useReader();
  const { token } = theme.useToken();
  // Percentages, and not amounts of money: 77.5% and not 77.50%.
  const write = (number: number) =>
    toFigure(number)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '');
  const value = toNumber(props.value) ?? 0;
  const max = toNumber(props.max);
  const most = max !== undefined && max > 0 ? max : 100;
  // Without a unit and an end, it can only be a percentage.
  const behind = toPlain(toLabel(unit ?? (max === undefined ? '%' : '')));
  const [now, after] = splitUnit(write(value), behind);
  // 620 of 800, but neither 62 of 100% nor 2 of 6 of 6 steps.
  const isSaid = behind === '%' || behind.split(/\D+/).includes(String(max));
  const of =
    max === undefined || isSaid ? '' : ` / ${splitUnit(write(max), behind)[0]}`;
  const name = toLabel(label);
  return (
    // One below the other, so that the lengths can be compared.
    <Box className="iui-block iui-field iui-wide">
      <div className="iui-label">
        <span>{name}</span>{' '}
        <span className="iui-now">
          {now}
          <span>
            {of}
            {words.gap(after)}
            {after}
          </span>
        </span>
      </div>
      <AntProgress
        aria-label={toPlain(name)}
        // Read aloud, so without many digits.
        percent={Math.round(Math.min(Math.max(value / most, 0), 1) * 1000) / 10}
        showInfo={false}
        size={{ height: 8 }}
        strokeColor={COLORS[toTone(tone) ?? 'info'] ?? 'var(--ui-accent)'}
        railColor={token.colorFillSecondary}
        style={{ lineHeight: 1 }}
        // Eased, it never catches up with a value that changes in every frame.
        styles={{ track: { transition: 'none' } }}
      />
    </Box>
  );
};

export const Note = ({ text, tone, children }: Props<'Note'>) => {
  const { toText } = useReader();
  const { token } = theme.useToken();
  const type = toTone(tone) ?? 'info';
  // Beside the first line, and not in the middle of many.
  const root = {
    alignItems: 'flex-start',
    borderRadius: token.borderRadiusLG + 2,
  };
  const icon = { marginTop: (token.fontSize * (token.lineHeight - 1)) / 2 };
  return (
    <Alert
      className="iui-block"
      type={type}
      variant="filled"
      title={
        <div style={LINES}>
          <Inside>{toText(text, children)}</Inside>
        </div>
      }
      showIcon
      // Colour is for what is good or bad.
      styles={
        type === 'info'
          ? {
              root: { ...root, background: token.colorFillTertiary },
              icon: { ...icon, color: token.colorTextTertiary },
            }
          : { root, icon }
      }
    />
  );
};

export const Text = ({ content, muted, children }: Props<'Text'>) => {
  const { toText } = useReader();
  return (
    <Typography.Text
      className="iui-line"
      type={muted ? 'secondary' : undefined}
      style={LINES}
    >
      <Inside>{toText(content, children)}</Inside>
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
    <OwnLine>
      <AntTag
        className="iui-line"
        color={
          meaning
            ? TAG_COLORS[meaning]
            : oneOf(color, ['green', 'red', 'orange', 'blue', 'default'])
        }
        style={{ marginInlineEnd: 0 }}
      >
        {toLabel(text, children)}
      </AntTag>
    </OwnLine>
  );
};

interface Line {
  key: number;
  cells: Record<string, unknown>;
}

/** Long texts wrap, in a table that is otherwise as wide as it needs to be. */
const CELL = { ...LINES, maxWidth: 240, minWidth: '100%' };
/** The digits of figures stand below each other. */
const FIGURE_CELL = { ...LINES, maxWidth: 240, marginInlineStart: 'auto' };

/**
 * One column for each field. An element in a field that two columns show would
 * be drawn twice, and tables inside of tables many times over.
 */
const readColumns = (
  columns: unknown,
  lines: Line[],
  { toCell, toLabel }: Reader,
) => {
  const areLists = Array.isArray(lines[0]?.cells);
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
  return [...byField].map(([field, title], i) => {
    const values = lines.map(({ cells }) => cells[field]);
    const hasFigures = areFigures(values);
    const hasAmounts =
      hasFigures &&
      areAmounts(
        values.filter((value) => typeof value === 'number'),
        [field, title],
      );
    // The first column says what a line is about, also where it is a number.
    const isAtEnd = hasFigures && i > 0;
    const style = isAtEnd ? FIGURE_CELL : CELL;
    // In line with what is above and below the table.
    const edge = {
      paddingInlineStart: i === 0 ? 0 : undefined,
      paddingInlineEnd: i === byField.size - 1 ? 0 : undefined,
    };
    return {
      key: field,
      align: isAtEnd ? ('right' as const) : undefined,
      title: <div style={style}>{title}</div>,
      onHeaderCell: () => ({
        style: { ...edge, fontSize: 'var(--ui-small)', fontWeight: 500 },
      }),
      onCell: () => ({ style: edge }),
      render: (_: unknown, { cells }: Line) => {
        const value = cells[field];
        const cell = toCell(value, most);
        return (
          <div style={style}>
            {hasAmounts && typeof value === 'number'
              ? groupDigits(String(cell))
              : cell}
          </div>
        );
      },
    };
  });
};

export const Table = ({ columns, rows }: Props<'Table'>) => {
  const reader = useReader();
  const { token } = theme.useToken();
  const quiet = useMemo<ThemeConfig>(
    () => ({
      components: {
        Table: {
          colorBgContainer: 'transparent',
          headerBg: 'transparent',
          headerColor: token.colorTextSecondary,
          headerSplitColor: 'transparent',
          rowHoverBg: 'transparent',
          cellPaddingBlockSM: 10,
          cellPaddingInlineSM: 12,
        },
      },
    }),
    [token.colorTextSecondary],
  );
  const lines: Line[] = toList(rows).map((cells, key) => ({
    key,
    cells: (cells ?? {}) as Record<string, unknown>,
  }));
  return (
    <Box className="iui-block iui-table">
      <ConfigProvider theme={quiet}>
        <Inside>
          <AntTable<Line>
            size="small"
            scroll={{ x: 'max-content' }}
            pagination={lines.length > MOST.rows && { pageSize: MOST.rows }}
            dataSource={lines}
            columns={readColumns(columns, lines, reader)}
          />
        </Inside>
      </ConfigProvider>
    </Box>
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
