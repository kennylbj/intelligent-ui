/** Words that the components themselves put on screen. */
export const text = {
  yes: '是',
  no: '否',
  /** Between the name of a slider and its value. */
  colon: '：',
  /** The small slices of a pie, added up. */
  others: '其他',
  /** Below a component that draws only the beginning of its data. */
  cut: (shown: number, all: number) => `只显示前 ${shown} 项，共 ${all} 项`,
  noChart: '图表没有加载成功，请刷新页面',
} as const;
