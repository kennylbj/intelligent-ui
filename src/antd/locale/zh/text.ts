import type { Words } from '../words.js';

export const zh: Words = {
  yes: '是',
  no: '否',
  colon: '：',
  gap: () => '',
  others: '其他',
  cut: (shown, all) => `只显示前 ${shown} 项，共 ${all} 项`,
  noChart: '图表没有加载成功，请刷新页面',
  charts: 'ZH',
};
