import type { Hints, Words } from '../words.js';

export const zh: Words = {
  yes: '是',
  no: '否',
  gap: () => '',
  others: '其他',
  cut: (shown, all) => `只显示前 ${shown} 项，共 ${all} 项`,
  noChart: '图表没有加载成功，请刷新页面',
  charts: 'ZH',
};

export const zhHints: Hints = {
  codes: /编号|代码|号码|序号|邮编|电话|手机|[账工卡单学证户]号|年份$|^年度?$/,
  ordered:
    /[一二三四五六七八九十]+(月|季|周|年|日|天|期|阶段)|(周|星期)[一二三四五六日天]|[上下]半年|[上中下]旬|^(早|上午|中午|下午|傍晚|晚)|^[春夏秋冬][季天]?$/,
};
