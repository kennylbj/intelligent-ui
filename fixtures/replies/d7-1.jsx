export default function App() {
  const rows = [
    { year: '2023', plan: 100, actual: 95 },
    { year: '2024', plan: 120, actual: 126 },
    { year: '2025', plan: 150, actual: 148 },
    { year: '2026', plan: 180, actual: 171 },
  ];
  const totalPlan = rows.reduce((s, r) => s + r.plan, 0);
  const totalActual = rows.reduce((s, r) => s + r.actual, 0);
  const diff = rows.map(r => ({
    year: r.year,
    计划: r.plan,
    实际: r.actual,
    差额: r.actual - r.plan,
    达成率: (r.actual / r.plan * 100).toFixed(1) + '%',
  }));
  return (
    <Stack>
      <Chart type="bar" data={rows} x="year" y={['plan', 'actual']} unit="亿" />
      <Stack direction="row">
        <Stat label="累计计划" value={totalPlan} unit="亿" />
        <Stat label="累计实际" value={totalActual} unit="亿" />
        <Stat label="整体达成率" value={(totalActual / totalPlan * 100).toFixed(1) + '%'} unit="" tone="warning" />
      </Stack>
      <Table
        columns={[
          { key: 'year', title: '年份' },
          { key: '计划', title: '计划(亿)' },
          { key: '实际', title: '实际(亿)' },
          { key: '差额', title: '差额(亿)' },
          { key: '达成率', title: '达成率' },
        ]}
        rows={diff}
      />
      <Note text="2024 年超额 6 亿；2023、2025、2026 年均未达标，其中 2026 年缺口 9 亿最大。" tone="info" />
    </Stack>
  );
}
