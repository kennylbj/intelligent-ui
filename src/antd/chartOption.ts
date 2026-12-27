import type { EChartsOption } from 'echarts';
import { text } from './locale/zh/text.js';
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

/** Pixels below which a name on the axis is not worth breaking into lines. */
const MIN_ROOM = 24;
const MAX_LINES = 4;

/** A pie narrower than this has its percentages below the names. */
const NARROW = 480;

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
}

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
  const rows = toList<Record<string, unknown>>(props.data, most).filter(
    (row) => typeof row === 'object' && row !== null,
  );
  const x = toPlain(props.x);
  const series = y
    .map((name) => ({
      name: name.slice(0, MAX_NAME),
      values: rows.map((row) => toNumber(row[name]) ?? null),
    }))
    .filter(({ values }) => values.some((value) => value !== null));
  if (series.length === 0) return null;
  return {
    type: props.type === 'line' || props.type === 'pie' ? props.type : 'bar',
    names: rows.map((row) => toPlain(row[x]).slice(0, MAX_NAME)),
    series,
    unit: toPlain(props.unit).slice(0, MAX_NAME),
  };
};

/** Largest first, and never more slices than there are colours. */
const slices = ({ names, series }: ChartData, most: number) => {
  const values = series[0]?.values ?? [];
  const all = names
    .map((name, i) => ({ name, value: Math.max(values[i] ?? 0, 0) }))
    .sort((a, b) => b.value - a.value);
  if (all.length <= most) return all;
  const rest = all.slice(most - 1).reduce((sum, { value }) => sum + value, 0);
  return [...all.slice(0, most - 1), { name: text.others, value: rest }];
};

export const chartOption = (
  chart: ChartData,
  theme: ChartTheme,
  width: number,
  measure: Measure,
): EChartsOption => {
  const { type, names, series, unit } = chart;
  // There are no more than eight hues that everyone can tell apart. Further
  // series are grey, and told apart by the tooltip.
  const hues = theme.dark ? DARK : LIGHT;
  const color = [...hues, ...Array(MOST.series).fill(theme.quiet)];
  const label = { color: theme.quiet, fontFamily: theme.font };
  const valueLabel = {
    ...label,
    show: true,
    position: 'top' as const,
    formatter: ({ value }: { value?: unknown }) => format(value),
  };
  const base: EChartsOption = {
    color,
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
      valueFormatter: (value) => `${format(value)}${unit}`,
    },
  };

  if (type === 'pie') {
    return {
      ...base,
      tooltip: { ...base.tooltip, trigger: 'item' },
      series: [
        {
          type: 'pie',
          radius: ['40%', '65%'],
          data: slices(chart, hues.length),
          itemStyle: { borderColor: theme.surface, borderWidth: 2 },
          label: {
            ...label,
            formatter: width < NARROW ? '{b}\n{d}%' : '{b} {d}%',
          },
        },
      ],
    };
  }

  const legend = series.length > 1;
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
    legend: legend
      ? { bottom: 0, icon: 'roundRect', textStyle: label }
      : undefined,
    grid: {
      left: 8,
      right: 24,
      top: unit ? 36 : 24,
      bottom: legend ? 36 : 8,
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
      name: unit,
      nameTextStyle: { ...label, align: 'right' },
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
            // The last value stands for the line; the rest is in the tooltip.
            data: values.map((value, i) =>
              i === values.length - 1 ? { value, label: valueLabel } : value,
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
