import type { EChartsOption } from 'echarts';
import { text } from './locale/zh/text.js';
import { toList, toNumber, toPlain } from './read.js';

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

const MAX_ROWS = 1000;
const MAX_SERIES = 20;
const MAX_MARKS = 5000;
const MAX_NAME = 50;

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
    .slice(0, MAX_SERIES)
    .map(toPlain);
  const most = Math.min(MAX_ROWS, Math.floor(MAX_MARKS / (y.length || 1)));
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
): EChartsOption => {
  const { type, names, series, unit } = chart;
  // There are no more than eight hues that everyone can tell apart. Further
  // series are grey, and told apart by the tooltip.
  const hues = theme.dark ? DARK : LIGHT;
  const color = [...hues, ...Array(MAX_SERIES).fill(theme.quiet)];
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
          label: { ...label, formatter: '{b} {d}%' },
        },
      ],
    };
  }

  const legend = series.length > 1;
  const labelled = names.length * series.length <= MAX_LABELS;
  const room = Math.max((width - 64) / Math.max(names.length, 1) - 8, 24);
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
      axisLabel:
        names.length <= MAX_LABELS
          ? { ...label, interval: 0, width: room, overflow: 'break' }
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
