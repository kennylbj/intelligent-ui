/** What the model is told about each component. Tested wording: see AGENTS.md. */
export const about = {
  Stack: '排列子内容，默认纵向；row 横向并自动换行',
  Section: '带标题的卡片，把相关内容放在一起',
  Stat: '一个关键数字',
  Note: '提示或结论',
  Text: '一段文字',
  Tag: '状态标签',
  Table: '表格。rows 是对象数组，columns 的 key 对应对象的字段',
  Chart:
    '图表。data 是对象数组，x 是分类字段名，y 是数值字段名的数组，字段名会显示成图例，用中文',
  Tabs: '标签页，子内容是若干 TabItem',
  TabItem: '一个标签页',
  Steps: '步骤或时间线，current 是进行到第几步（从 0 开始）',
  Slider: '滑块',
  NumberInput: '数字输入框',
  Select: '下拉选择',
  Switch: '开关',
  Checkbox: '勾选框',
  TextInput: '文字输入框',
  Button: '按钮',
} as const;
