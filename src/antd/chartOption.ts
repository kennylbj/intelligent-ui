import type { EChartsOption } from 'echarts';
import { toList, toNumber, toPlain } from './read.js';
import { MOST } from './sizes.js';

/*
 * Eight hues in a fixed order. The order is what keeps neighbours apart for
 * colour-blind readers; it was checked on both surfaces of Ant Design.
 */
const LIGHT = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
];
const DARK = [
  '#338ced',
  '#e76624',
  '#00a888',
  '#d28e05',
  '#e24d8b',
  '#0aac23',
  '#9887ef',
  '#eb6263',
];

const MAX_NAME = 50;
const short = (name: string) =>
  name.length > MAX_NAME ? `${name.slice(0, MAX_NAME)}\u2026` : name;

/** Pixels below which a name on the axis is not worth breaking into lines. */
const MIN_ROOM = 24;
const MAX_LINES = 4;

/** Pixels of a pie: its radius, and the lines and gaps beside it. */
const RADIUS = 84;
const LINE = { length: 12, length2: 8 };
const BESIDE = RADIUS + LINE.length + LINE.length2 + 16;

export type Measure = (text: string) => number;

/**
 * Breaks a name into lines. ECharts can do that too, but version 6 guesses the
 * widths on a slow computer, and then cuts off the last line.
 */
export const wrap = (name: string, room: number, measure: Measure): string => {
  const fits = (text: string) => measure(text.trimEnd()) <= room;
  const lines: string[] = [];
  let line = '';
  // Words stay whole if they can. Chinese may break after every character.
  for (const word of name.match(/[\w.,%]+-?|./gsu) ?? []) {
    for (const part of fits(word) ? [word] : word) {
      if (line && !fits(line + part)) {
        lines.push(line.trimEnd());
        line = part.trimStart();
      } else {
        line += part;
      }
    }
  }
  if (lines.length < MAX_LINES) return [...lines, line].join('\n');
  return `${lines.slice(0, MAX_LINES).join('\n')}\u2026`;
};

/** With more marks than this, values are left to the axis and the tooltip. */
const MAX_LABELS = 12;

/** ECharts formats the axis like this, but not the labels and the tooltip. */
const format = (value: unknown): string =>
  typeof value === 'number'
    ? value.toLocaleString('en-US', {
        maximumFractionDigits: Math.abs(value) < 1 ? 4 : 2,
      })
    : '\u2014';

export interface ChartTheme {
  dark: boolean;
  surface: string;
  ink: string;
  quiet: string;
  line: string;
  font: string;
  /** What the smallest slices of a pie are called together. */
  others: string;
  /** Between a number and its unit. */
  gap: (unit: string) => string;
}

/**
 * There are no more than eight hues that everyone can tell apart. Further
 * series are grey, and told apart by the tooltip.
 */
const colorsOf = ({ dark, quiet }: ChartTheme): string[] => [
  ...(dark ? DARK : LIGHT),
  ...Array(MOST.series).fill(quiet),
];

export interface ChartData {
  type: 'bar' | 'line' | 'pie';
  names: string[];
  series: { name: string; values: (number | null)[] }[];
  unit: string;
}

/** Reads the props, or returns null when there is nothing to plot. */
export const readChart = (props: {
  type?: unknown;
  data?: unknown;
  x?: unknown;
  y?: unknown;
  unit?: unknown;
}): ChartData | null => {
  const y = [...new Set([props.y].flat())]
    .filter((key) => key !== undefined && key !== null)
    .slice(0, MOST.series)
    .map(toPlain);
  const most = Math.min(MOST.points, Math.floor(MOST.marks / (y.length || 1)));
  const rows = toList(props.data, most).map(
    (row) => (row ?? {}) as Record<string, unknown>,
  );
  const x = toPlain(props.x);
  const series = y
    .map((name) => ({
      name: short(name),
      values: rows.map((row) => toNumber(row[name]) ?? null),
    }))
    .filter(({ values }) => values.some((value) => value !== null));
  if (series.length === 0) return null;
  const type =
    props.type === 'line' || props.type === 'pie' ? props.type : 'bar';
  if (type === 'pie' && !series[0]?.values.some((value) => (value ?? 0) > 0)) {
    return null;
  }
  return {
    type,
    names: rows.map((row) => short(toPlain(row[x]))),
    series,
    unit: short(toPlain(props.unit)),
  };
};

/**
 * The slices in the order of the program, so that a colour stays with its name
 * while the values change. Never more of them than there are colours.
 */
const slicesOf = ({ names, series }: ChartData, others: string) => {
  const values = series[0]?.values ?? [];
  let slices = names.map((name, i) => ({
    name,
    value: Math.max(values[i] ?? 0, 0),
  }));
  const sum = (some: typeof slices) =>
    some.reduce((all, { value }) => all + value, 0);
  const total = sum(slices);
  const most = LIGHT.length;
  if (slices.length > most) {
    const largest = [...slices]
      .sort((a, b) => b.value - a.value)
      .slice(0, most - 1);
    const rest = slices.filter((slice) => !largest.includes(slice));
    slices = slices.filter((slice) => largest.includes(slice));
    slices.push({ name: others, value: sum(rest) });
  }
  return slices.map((slice) => ({
    ...slice,
    label: `${slice.name} ${Number(((100 * slice.value) / total).toFixed(2))}%`,
  }));
};

export interface LegendItem {
  key: number;
  name: string;
  color: string;
}

/**
 * What to list below the chart: the series if there are several, and the
 * slices of a pie if there is no room for their names around it.
 */
export const legendOf = (
  chart: ChartData,
  theme: ChartTheme,
  width: number,
  measure: Measure,
): LegendItem[] | null => {
  const names =
    chart.type === 'pie'
      ? slicesOf(chart, theme.others).map(({ label }) => label)
      : chart.series.map(({ name }) => name);
  if (chart.type === 'pie') {
    // Not known yet, or on a hidden tab.
    if (width === 0) return null;
    const room = width / 2 - BESIDE;
    if (names.every((name) => measure(name) <= room)) return null;
  } else if (names.length < 2) {
    return null;
  }
  const color = colorsOf(theme);
  return names.map((name, i) => ({ key: i, name, color: color[i] ?? '' }));
};

export const chartOption = (
  chart: ChartData,
  theme: ChartTheme,
  width: number,
  measure: Measure,
): EChartsOption => {
  const { type, names, series, unit } = chart;
  const label = { color: theme.quiet, fontFamily: theme.font };
  const valueLabel = {
    ...label,
    show: true,
    position: 'top' as const,
    formatter: ({ value }: { value?: unknown }) => format(value),
  };
  const base: EChartsOption = {
    color: colorsOf(theme),
    animation: false,
    // The first dimension of an axis chart is the position of the category.
    aria: {
      enabled: true,
      label: { data: { excludeDimensionId: type === 'pie' ? [] : [0] } },
    },
    textStyle: { fontFamily: theme.font, color: theme.ink },
    tooltip: {
      // Drawn on the canvas. Names and units come from the program, so they
      // must not end up in HTML.
      renderMode: 'richText',
      confine: true,
      backgroundColor: theme.surface,
      borderColor: theme.line,
      textStyle: { color: theme.ink, fontSize: 13 },
      valueFormatter: (value) => `${format(value)}${theme.gap(unit)}${unit}`,
    },
  };

  const legend = legendOf(chart, theme, width, measure);
  if (type === 'pie') {
    return {
      ...base,
      tooltip: { ...base.tooltip, trigger: 'item' },
      series: [
        {
          type: 'pie',
          radius: [RADIUS * 0.6, RADIUS],
          data: slicesOf(chart, theme.others).map(
            ({ name, value, label: formatter }) => ({
              name,
              value,
              label: { formatter: () => formatter },
            }),
          ),
          itemStyle: { borderColor: theme.surface, borderWidth: 2 },
          label: { ...label, show: !legend },
          labelLine: { ...LINE, show: !legend },
        },
      ],
    };
  }

  const labelled = names.length * series.length <= MAX_LABELS;
  const room = (width - 64) / names.length - 8;
  const wrapped =
    names.length <= MAX_LABELS && room >= MIN_ROOM
      ? names.map((name) => wrap(name, room, measure))
      : null;
  return {
    ...base,
    tooltip: {
      ...base.tooltip,
      trigger: 'axis',
      axisPointer: { type: type === 'bar' ? 'shadow' : 'line' },
    },
    // Not the name of the axis: that one is cut off at the edge.
    graphic: {
      type: 'text',
      left: 8,
      top: 4,
      silent: true,
      style: {
        text: unit,
        fill: theme.quiet,
        font: `12px ${theme.font}`,
        width: width - 16,
        overflow: 'truncate',
      },
    },
    grid: {
      left: 8,
      right: 24,
      top: unit ? 36 : 24,
      bottom: 8,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: names,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: theme.line } },
      axisLabel: wrapped
        ? {
            ...label,
            interval: 0,
            lineHeight: 14,
            formatter: (_: string, i: number) => wrapped[i] ?? '',
          }
        : { ...label, hideOverlap: true },
    },
    yAxis: {
      type: 'value',
      axisLabel: label,
      splitLine: { lineStyle: { color: theme.line } },
    },
    series: series.map(({ name, values }) =>
      type === 'line'
        ? {
            type: 'line',
            name,
            symbol: 'circle',
            symbolSize: 8,
            showSymbol: names.length <= MAX_LABELS * 2,
            lineStyle: { width: 2 },
            itemStyle: { borderColor: theme.surface, borderWidth: 2 },
            labelLayout: { hideOverlap: true },
            // The last value stands for a short line; the rest is in the
            // tooltip. It ends at its point, which is close to the edge.
            data: values.map((value, i) =>
              i === values.length - 1
                ? { value, label: { ...valueLabel, align: 'right' as const } }
                : value,
            ),
          }
        : {
            type: 'bar',
            name,
            barMaxWidth: 24,
            barGap: '10%',
            label: { ...valueLabel, show: labelled },
            labelLayout: { hideOverlap: true },
            data: values.map((value) => ({
              value,
              itemStyle: {
                borderRadius:
                  value !== null && value < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0],
              },
            })),
          },
    ),
  };
};
