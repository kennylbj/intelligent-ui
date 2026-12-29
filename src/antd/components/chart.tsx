import { Empty, theme } from 'antd';
import type { ECharts } from 'echarts';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  type ChartData,
  type ChartTheme,
  chartOption,
  colorsOf,
  format,
  heightOf,
  isLying,
  type Measure,
  readChart,
  slicesOf,
  unitAbove,
} from '../chartOption.js';
import { joinUnit } from '../figures.js';
import { Box, isDark } from '../look.js';
import { type Props, toList } from '../read.js';
import { useReader } from '../useReader.js';
import { Cut } from './layout.js';

/** A canvas takes memory by its size. */
const WIDEST = 1600;

/**
 * Milliseconds. A chart moves to its new values, but only if it has been still
 * for a while: it follows a slider that is dragged, a picture or a reply that
 * grows at once, or it would never get there.
 */
const MOTION = { duration: 300, rest: 400 };

const isMotionReduced = (): boolean =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** All that a movement can't change: everything but the values. */
const outlineOf = (chart: ChartData): string => {
  const { series, ...rest } = chart;
  // Bars turn when a value falls below zero.
  return JSON.stringify([rest, series.map(({ name }) => name), isLying(chart)]);
};

/** Measures text in the size that ECharts uses. */
const measureIn = (font: string): Measure => {
  const context = document.createElement('canvas').getContext('2d');
  if (context) context.font = `12px ${font}`;
  return (text) => context?.measureText(text).width ?? 12 * text.length;
};

/*
 * The names of the colours are not drawn by ECharts, because they come from the
 * program: here they wrap, however long and however many they are.
 */

const Dot = ({ color }: { color: string | undefined }) => (
  <span className="iui-dot" style={{ background: color }} />
);

/** Above the chart: its title, the series if there are several, and the unit. */
const Head = ({
  title,
  chart,
  look,
}: {
  title: ReactNode;
  chart: ChartData;
  look: ChartTheme;
}) => {
  const { type, series } = chart;
  // A pie has a list of its own.
  const unit = type === 'pie' ? '' : unitAbove(chart);
  const colors = colorsOf(look);
  const names = type !== 'pie' && series.length > 1 && (
    <div className="iui-names">
      {series.map(({ name }, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: names may be there twice.
        <span key={i}>
          <Dot color={colors[i]} />
          {name}
        </span>
      ))}
    </div>
  );
  if (!title && !unit && !names) return null;
  return (
    <div className="iui-block iui-head">
      {title ? <div className="iui-title">{title}</div> : names || <span />}
      {unit && <span className="iui-label">{unit}</span>}
      {title && names}
    </div>
  );
};

/** The slices of a pie, with their values and shares. */
const Slices = ({ chart, look }: { chart: ChartData; look: ChartTheme }) => {
  const { unit } = chart;
  const slices = slicesOf(chart, look.others);
  const colors = colorsOf(look);
  // Values that are percentages already.
  const areShares =
    ['', '%'].includes(unit) &&
    slices.every(({ value, share }) => share === `${format(value)}%`);
  return (
    <div className="iui-slices">
      {slices.map(({ name, value, share }, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: names may be there twice.
        <div className="iui-slice" key={i}>
          <Dot color={colors[i]} />
          <span>{name}</span>
          {areShares || <b>{joinUnit(format(value), unit, look.gap)}</b>}
          <span className="iui-share">{share}</span>
        </div>
      ))}
    </div>
  );
};

const Nothing = ({ why }: { why?: string }) => (
  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={why} />
);

const Plot = ({ title, chart }: { title: ReactNode; chart: ChartData }) => {
  const box = useRef<HTMLDivElement>(null);
  const [plot, setPlot] = useState<ECharts | null>(null);
  const [width, setWidth] = useState(0);
  const [isMissing, setMissing] = useState(false);
  const { token } = theme.useToken();
  const { words } = useReader();
  const look = useMemo<ChartTheme>(
    () => ({
      dark: isDark(token.colorBgContainer),
      surface: token.colorBgContainer,
      ink: token.colorText,
      quiet: token.colorTextSecondary,
      line: token.colorBorderSecondary,
      font: token.fontFamily,
      others: words.others,
      gap: words.gap,
    }),
    [token, words],
  );
  const measure = useMemo(() => measureIn(look.font), [look.font]);
  const height = heightOf(chart, width, measure);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    let made: ECharts | null = null;
    let gone = false;
    const observer = new ResizeObserver(() => {
      setWidth(element.clientWidth);
      // Zero while the chart is on a hidden tab.
      if (element.clientWidth > 0) made?.resize({ width: 'auto' });
    });
    observer.observe(element);
    const start = (echarts: typeof import('echarts')) => {
      if (gone) return;
      made = echarts.init(element, null, {
        locale: words.charts,
        width: element.clientWidth ? undefined : 1,
      });
      setPlot(made);
    };
    import('echarts').then(start).catch((error: unknown) => {
      // Mostly a page that was open while a new version was deployed.
      setMissing(true);
      reportError(error);
    });
    return () => {
      gone = true;
      observer.disconnect();
      made?.dispose();
      setPlot(null);
    };
  }, [words]);

  /** What is on the canvas, and since when. */
  const last = useRef({
    plot: null as ECharts | null,
    look: null as ChartTheme | null,
    outline: '',
    at: 0,
  });

  // The same data arrives as new objects with every drawing.
  const data = JSON.stringify(chart);
  useEffect(() => {
    // Disposed when the language has just changed: a new one is on its way.
    if (!plot || plot.isDisposed() || width === 0) return;
    plot.resize({ width: 'auto', height });
    const now: ChartData = JSON.parse(data);
    const option = chartOption(now, look, width, measure);
    const outline = `${width} ${height} ${outlineOf(now)}`;
    const at = performance.now();
    const { current: before } = last;
    last.current = { plot, look, outline, at };
    const moves =
      token.motion &&
      before.plot === plot &&
      before.look === look &&
      before.outline === outline &&
      at - before.at > MOTION.rest &&
      !isMotionReduced();
    if (moves) {
      plot.setOption(
        {
          ...option,
          animation: true,
          // Of what is new, such as a figure on the axis, and of the rest.
          animationDuration: MOTION.duration,
          animationDurationUpdate: MOTION.duration,
        },
        // The axes are made anew. Merged, they would keep old settings.
        { replaceMerge: ['xAxis', 'yAxis'] },
      );
    } else {
      plot.setOption(option, { notMerge: true });
    }
  }, [plot, data, width, height, look, measure, token.motion]);

  if (isMissing) return <Nothing why={words.noChart} />;
  // Out of the flow: a canvas has a width of its own. A table would grow to it,
  // the canvas follow, and so on.
  const canvas = (
    <div
      ref={box}
      data-chart={chart.type}
      style={{ position: 'absolute', inset: 0 }}
    />
  );
  return chart.type === 'pie' ? (
    <Box className="iui-block iui-pie">
      <Head title={title} chart={chart} look={look} />
      <div style={{ position: 'relative', height, flex: `0 0 ${height}px` }}>
        {canvas}
      </div>
      <Slices chart={chart} look={look} />
    </Box>
  ) : (
    <Box className="iui-block" style={{ maxWidth: WIDEST }}>
      <Head title={title} chart={chart} look={look} />
      <div style={{ position: 'relative', height, minWidth: 160 }}>
        {canvas}
      </div>
    </Box>
  );
};

export const Chart = (props: Props<'Chart'>) => {
  const { toLabel } = useReader();
  const chart = readChart(props);
  if (!chart) return <Nothing />;
  return (
    <>
      {/* The canvas can't move to the other place that it has in a pie. */}
      <Plot
        key={chart.type === 'pie' ? 'pie' : 'axes'}
        title={toLabel(props.title)}
        chart={chart}
      />
      <Cut shown={chart.names.length} all={toList(props.data).length} />
    </>
  );
};
