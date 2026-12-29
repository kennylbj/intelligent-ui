import type { EChartsOption } from 'echarts';
import { isInOrder, joinUnit } from './figures.js';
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

/** With more points than this, a line has no dots, not even hidden ones. */
const MAX_DOTS = 100;

/** ECharts formats the axis like this, but not the labels and the tooltip. */
export const format = (value: unknown): string =>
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
export const colorsOf = ({ dark, quiet }: ChartTheme): string[] => [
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

export interface Slice {
  name: string;
  value: number;
  /** Of all slices together, as a percentage. */
  share: string;
}

/**
 * The slices in the order of the program, so that a colour stays with its name
 * while the values change. Never more of them than there are colours.
 */
export const slicesOf = (
  { names, series }: ChartData,
  others: string,
): Slice[] => {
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
    share: `${Number(((100 * slice.value) / total).toFixed(2))}%`,
  }));
};

/** Things that are compared, and don't follow on each other. */
const MAX_ROWS = 8;

/**
 * Whether the bars lie on their side. Then there is room for the names, and
 * every bar ends in its value.
 */
export const isLying = ({ type, names, series }: ChartData): boolean =>
  type === 'bar' &&
  series.length === 1 &&
  names.length <= MAX_ROWS &&
  !isInOrder(names) &&
  !hasNegative(series);

const hasNegative = (series: ChartData['series']): boolean =>
  series.some(({ values }) => values.some((value) => (value ?? 0) < 0));

/** A unit that can stand behind every value: 45%, 12 kWh, but not `per year`. */
const isShort = (unit: string): boolean => unit.length <= 4;

/** The unit where it is written once, above the chart. */
export const unitAbove = (chart: ChartData): string =>
  isLying(chart) && isShort(chart.unit) ? '' : chart.unit;

/** Pixels of an upright chart, and of a pie. */
const HEIGHT = 220;
const RADIUS = 80;
/** Of one lying bar, with a name of one line. */
const ROW = 34;
const LINE = 16;

/** The names beside lying bars: up to a third of the width, or 200 pixels. */
const wrapBeside = (
  names: string[],
  width: number,
  measure: Measure,
): string[] =>
  // Not known yet, or on a hidden tab.
  width === 0
    ? names
    : names.map((name) => wrap(name, Math.min(width * 0.34, 200), measure));

/** With less room the names take more lines, and the chart is never lower. */
export const heightOf = (
  chart: ChartData,
  width: number,
  measure: Measure,
): number => {
  if (chart.type === 'pie') return 2 * RADIUS + 8;
  if (!isLying(chart)) return HEIGHT;
  const lines = wrapBeside(chart.names, width, measure).map(
    (name) => name.split('\n').length,
  );
  return chart.names.length * Math.max(ROW, Math.max(...lines) * LINE + 12);
};

export const chartOption = (
  chart: ChartData,
  theme: ChartTheme,
  width: number,
  measure: Measure,
): EChartsOption => {
  const { type, names, series, unit } = chart;
  const isBelowZero = hasNegative(series);
  const withUnit = (value: unknown) => joinUnit(format(value), unit, theme.gap);
  const quiet = { color: theme.quiet, fontFamily: theme.font };
  const figure = {
    show: true,
    color: theme.ink,
    fontFamily: theme.font,
    fontWeight: 600,
  };
  const isOnSide = isLying(chart);
  const base: EChartsOption = {
    color: colorsOf(theme),
    animation: false,
    // One dimension of an axis chart is the position of the category.
    aria: {
      enabled: true,
      label: {
        data: {
          excludeDimensionId: type === 'pie' ? [] : [isOnSide ? 1 : 0],
        },
      },
    },
    textStyle: { fontFamily: theme.font, color: theme.ink },
    tooltip: {
      // Drawn on the canvas. Names and units come from the program, so they
      // must not end up in HTML.
      renderMode: 'richText',
      confine: true,
      backgroundColor: theme.surface,
      borderColor: theme.line,
      borderRadius: 8,
      padding: [8, 12],
      textStyle: { color: theme.ink, fontSize: 13 },
      valueFormatter: withUnit,
    },
  };

  if (type === 'pie') {
    const slices = slicesOf(chart, theme.others);
    const isWhole = slices.filter(({ value }) => value > 0).length === 1;
    return {
      ...base,
      tooltip: { ...base.tooltip, trigger: 'item' },
      series: [
        {
          type: 'pie',
          radius: [RADIUS * 0.65, RADIUS],
          data: slices.map(({ name, value }) => ({ name, value })),
          // A gap and not a border, which would need the colour behind it.
          padAngle: isWhole ? 0 : 1.5,
          itemStyle: { borderRadius: 4 },
          label: { show: false },
          labelLine: { show: false },
        },
      ],
    };
  }

  if (isOnSide) {
    const [{ name, values } = { name: '', values: [] }] = series;
    const lines = wrapBeside(names, width, measure);
    const written = values.map((value) =>
      isShort(unit) ? withUnit(value) : format(value),
    );
    const widest = (texts: string[]) =>
      Math.max(...texts.flatMap((text) => text.split('\n')).map(measure));
    const beside = widest(lines) + 16;
    return {
      ...base,
      tooltip: {
        ...base.tooltip,
        trigger: 'axis',
        axisPointer: { type: 'none' },
      },
      // The values are bold, and so a little wider than measured.
      grid: {
        left: beside,
        right: widest(written) * 1.1 + 16,
        top: 0,
        bottom: 0,
      },
      xAxis: {
        type: 'value',
        show: false,
        min: 0,
        max: Math.max(...values.map((value) => value ?? 0)) || 1,
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: names,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: theme.ink,
          fontFamily: theme.font,
          interval: 0,
          lineHeight: LINE,
          align: 'left',
          margin: beside,
          formatter: (_: string, i: number) => lines[i] ?? '',
        },
      },
      series: [
        {
          type: 'bar',
          name,
          barWidth: 14,
          label: {
            ...figure,
            position: 'right',
            distance: 8,
            formatter: ({ dataIndex }) => written[dataIndex] ?? '',
          },
          itemStyle: { borderRadius: [0, 4, 4, 0] },
          data: values,
        },
      ],
    };
  }

  const marks = names.length * series.length;
  const labelled = type === 'bar' && marks <= MAX_LABELS;
  // The axis would only repeat what every bar says of itself.
  const isPlain =
    labelled &&
    series.length === 1 &&
    !isBelowZero &&
    (series[0]?.values ?? []).every(
      (value) => measure(format(value)) * 1.1 + 4 <= width / names.length,
    );
  const room = (width - (isPlain ? 0 : 40)) / names.length - 8;
  // Some of the months are enough, and better than all in pieces.
  const isBroken = (name: string) =>
    (name.match(/\w+/g) ?? []).some((word) => measure(word) > room);
  const wrapped =
    names.length <= MAX_LABELS &&
    room >= MIN_ROOM &&
    !(isInOrder(names) && names.some(isBroken))
      ? names.map((name) => wrap(name, room, measure))
      : null;
  // The value of a bar that goes down is between the bar and its name.
  const below = { ...quiet, margin: isBelowZero && labelled ? 22 : 8 };
  return {
    ...base,
    tooltip: {
      ...base.tooltip,
      trigger: 'axis',
      axisPointer: { type: type === 'bar' ? 'shadow' : 'line' },
    },
    grid: {
      left: 0,
      right: type === 'line' ? 8 : 0,
      top: 24,
      bottom: 0,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: names,
      axisTick: { show: false },
      // Names below the chart, and not across the bars that go down.
      axisLine: { onZero: false, lineStyle: { color: theme.line } },
      axisLabel: wrapped
        ? {
            ...below,
            interval: 0,
            lineHeight: 14,
            formatter: (_: string, i: number) => wrapped[i] ?? '',
          }
        : { ...below, hideOverlap: true },
    },
    yAxis: {
      type: 'value',
      splitNumber: 4,
      axisLabel: { ...quiet, show: !isPlain },
      splitLine: { show: !isPlain, lineStyle: { color: theme.line } },
    },
    series: series.map(({ name, values }) =>
      type === 'line'
        ? {
            type: 'line',
            name,
            symbol: 'circle',
            symbolSize: 8,
            showAllSymbol: true,
            lineStyle: { width: 2, cap: 'round', join: 'round' },
            areaStyle: series.length === 1 ? { opacity: 0.1 } : undefined,
            emphasis: { itemStyle: { opacity: 1 } },
            labelLayout: { hideOverlap: true },
            data: values.map((value, i) => {
              // The last value stands for the line; the rest is in the
              // tooltip. It ends at its point, which is close to the edge.
              if (i === values.length - 1) {
                const label = { ...figure, align: 'right' as const };
                return {
                  value,
                  label: { ...label, position: 'top', formatter: writeValue },
                };
              }
              // A point without neighbours has no line that shows it.
              const isAlone =
                (values[i - 1] ?? null) === null && values[i + 1] === null;
              if (isAlone) return value;
              // Where the pointer is, a dot appears.
              return names.length <= MAX_DOTS
                ? { value, itemStyle: { opacity: 0 } }
                : { value, symbol: 'none' };
            }),
          }
        : {
            type: 'bar',
            name,
            barMaxWidth: 28,
            barGap: '10%',
            label: { ...figure, show: labelled, formatter: writeValue },
            labelLayout: { hideOverlap: true },
            data: values.map((value) => {
              const isDown = (value ?? 0) < 0;
              return {
                value,
                label: { position: isDown ? 'bottom' : 'top' },
                itemStyle: {
                  borderRadius: isDown ? [0, 0, 4, 4] : [4, 4, 0, 0],
                },
              };
            }),
          },
    ),
  };
};

const writeValue = ({ value }: { value?: unknown }): string => format(value);
