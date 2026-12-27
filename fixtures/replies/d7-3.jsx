export default function App() {
  const plan = [100, 120, 150, 180];
  const actual = [95, 126, 148, 171];
  const years = ['2023', '2024', '2025', '2026'];

  const rows = years.map((y, i) => ({
    year: y,
    计划: plan[i],
    实际: actual[i],
    差异: actual[i] - plan[i],
    完成率: (actual[i] / plan[i] * 100).toFixed(1) + '%',
  }));

  const chartData = years.map((y, i) => ({
    year: y,
    计划: plan[i],
    实际: actual[i],
  }));

  return (
    <Stack>
      <Chart type="bar" data={chartData} x="year" y={['计划', '实际']} unit="亿元" />
      <Table
        columns={[
          { key: 'year', title: '年度' },
          { key: '计划', title: '计划' },
          { key: '实际', title: '实际' },
          { key: '差异', title: '差异' },
          { key: '完成率', title: '完成率' },
        ]}
        rows={rows}
      />
      <Note text="四年合计：计划 550 亿，实际 540 亿，完成率 98.2%。" tone="info" />
    </Stack>
  );
}
