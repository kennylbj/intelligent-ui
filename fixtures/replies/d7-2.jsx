export default function App() {
  const rows = [
    { year: '2023', 计划: 100, 实际: 95 },
    { year: '2024', 计划: 120, 实际: 126 },
    { year: '2025', 计划: 150, 实际: 148 },
    { year: '2026', 计划: 180, 实际: 171 },
  ];
  const detail = rows.map(r => ({
    year: r.year,
    计划: r.计划,
    实际: r.实际,
    差额: r.实际 - r.计划,
    完成率: (r.实际 / r.计划 * 100).toFixed(1) + '%',
  }));
  const planSum = rows.reduce((s, r) => s + r.计划, 0);
  const actSum = rows.reduce((s, r) => s + r.实际, 0);
  return (
    <Stack>
      <Section title="计划 vs 实际（亿元）">
        <Chart type="bar" data={rows} x="year" y={['计划', '实际']} unit="亿元" />
      </Section>
      <Section title="关键数字">
        <Stack row>
          <Stat label="计划合计" value={planSum} unit="亿元" />
          <Stat label="实际合计" value={actSum} unit="亿元" />
          <Stat label="总差额" value={actSum - planSum} unit="亿元" tone={actSum - planSum < 0 ? 'danger' : 'success'} />
          <Stat label="整体完成率" value={(actSum / planSum * 100).toFixed(1)} unit="%" />
        </Stack>
        <Note text="2024 年是唯一超额的年份（+6 亿元）；2026 年缺口最大（-9 亿元）。" tone="warning" />
      </Section>
      <Section title="逐年明细">
        <Table
          columns={[
            { key: 'year', title: '年份' },
            { key: '计划', title: '计划（亿元）' },
            { key: '实际', title: '实际（亿元）' },
            { key: '差额', title: '差额（亿元）' },
            { key: '完成率', title: '完成率' },
          ]}
          rows={detail}
        />
      </Section>
    </Stack>
  );
}
