import { Empty, Flex, Typography, theme } from 'antd';
import type { ECharts } from 'echarts';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type ChartData,
  type ChartTheme,
  chartOption,
  type LegendItem,
  legendOf,
  type Measure,
  readChart,
} from '../chartOption.js';
import { type Props, toList } from '../read.js';
import { useReader } from '../useReader.js';
import { Cut, useBlockStyle } from './layout.js';

const HEIGHT = 260;
/** Of a pie whose names are below it and not around it. */
const LOW = 180;
/** A canvas takes memory by its size. */
const WIDEST = 1600;

/** Whether a colour of the theme is a dark one. */
const isDark = (color: string): boolean => {
  const [, r = 'ff', g = 'ff', b = 'ff'] = /^#(..)(..)(..)/.exec(color) ?? [];
  const light = [r, g, b].map((part) => Number.parseInt(part, 16));
  return light.reduce((sum, part) => sum + part, 0) < 3 * 128;
};

/** Measures text in the size that ECharts uses. */
const measureIn = (font: string): Measure => {
  const context = document.createElement('canvas').getContext('2d');
  if (context) context.font = `12px ${font}`;
  return (text) => context?.measureText(text).width ?? 12 * text.length;
};

/**
 * Names of the colours. Not drawn by ECharts, because the names come from the
 * program: here they wrap, however long and however many they are.
 */
const Legend = ({ items }: { items: LegendItem[] }) => {
  const { token } = theme.useToken();
  return (
    <Flex wrap justify="center" gap="4px 16px">
      {items.map(({ key, name, color }) => (
        <Flex key={key} gap={6} align="baseline">
          <span
            style={{ flex: 'none', width: 8, height: 8, background: color }}
          />
          <Typography.Text
            type="secondary"
            style={{ fontSize: token.fontSizeSM }}
          >
            {name}
          </Typography.Text>
        </Flex>
      ))}
    </Flex>
  );
};

const Nothing = ({ why }: { why?: string }) => (
  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={why} />
);

const Plot = ({ chart }: { chart: ChartData }) => {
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
  const legend = legendOf(chart, look, width, measure);
  const height = chart.type === 'pie' && legend ? LOW : HEIGHT;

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

  // The same data arrives as new objects with every drawing.
  const data = JSON.stringify(chart);
  useEffect(() => {
    // Disposed when the language has just changed: a new one is on its way.
    if (!plot || plot.isDisposed() || width === 0) return;
    plot.resize({ width: 'auto', height });
    const option = chartOption(JSON.parse(data), look, width, measure);
    plot.setOption(option, { notMerge: true });
  }, [plot, data, width, height, look, measure]);

  const style = useBlockStyle();
  if (isMissing) return <Nothing why={words.noChart} />;
  return (
    // Never lower than without the names below it: that would take away the
    // scroll bar of the page, which gives a pie the room for names around it.
    <Flex
      vertical
      justify="center"
      style={{ ...style, maxWidth: WIDEST, minHeight: HEIGHT }}
    >
      <div style={{ position: 'relative', height, minWidth: 160 }}>
        {/* Out of the flow: a canvas has a width of its own. A table would
            grow to it, the canvas follow, and so on. */}
        <div
          ref={box}
          data-chart={chart.type}
          style={{ position: 'absolute', inset: 0 }}
        />
      </div>
      {legend && <Legend items={legend} />}
    </Flex>
  );
};

export const Chart = (props: Props<'Chart'>) => {
  const chart = readChart(props);
  if (!chart) return <Nothing />;
  return (
    <>
      <Plot chart={chart} />
      <Cut shown={chart.names.length} all={toList(props.data).length} />
    </>
  );
};
