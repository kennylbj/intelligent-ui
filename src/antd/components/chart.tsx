import { Empty, theme } from 'antd';
import type { ECharts } from 'echarts';
import { useEffect, useRef, useState } from 'react';
import {
  type ChartData,
  chartOption,
  type Measure,
  readChart,
} from '../chartOption.js';
import type { Props } from '../read.js';
import { useBlockStyle } from './layout.js';

const HEIGHT = 260;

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

const Plot = ({ chart }: { chart: ChartData }) => {
  const box = useRef<HTMLDivElement>(null);
  const [plot, setPlot] = useState<ECharts | null>(null);
  const [width, setWidth] = useState(0);
  const { token } = theme.useToken();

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
    void import('echarts').then((echarts) => {
      if (gone) return;
      made = echarts.init(element, null, {
        locale: 'ZH',
        width: element.clientWidth ? undefined : 1,
        height: HEIGHT,
      });
      observer.observe(element);
      setPlot(made);
    });
    return () => {
      gone = true;
      observer.disconnect();
      made?.dispose();
    };
  }, []);

  // The same data arrives as new objects with every drawing.
  const data = JSON.stringify(chart);
  useEffect(() => {
    if (!plot || width === 0) return;
    const option = chartOption(
      JSON.parse(data),
      {
        dark: isDark(token.colorBgContainer),
        surface: token.colorBgContainer,
        ink: token.colorText,
        quiet: token.colorTextSecondary,
        line: token.colorBorderSecondary,
        font: token.fontFamily,
      },
      width,
      measureIn(token.fontFamily),
    );
    plot.setOption(option, { notMerge: true });
  }, [plot, data, width, token]);

  return (
    <div
      ref={box}
      data-chart={chart.type}
      style={{ ...useBlockStyle(), height: HEIGHT }}
    />
  );
};

export const Chart = (props: Props<'Chart'>) => {
  const chart = readChart(props);
  return chart ? (
    <Plot chart={chart} />
  ) : (
    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
  );
};
