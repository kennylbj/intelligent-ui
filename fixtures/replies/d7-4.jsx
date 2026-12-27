export default function App() {
  const data = [
    { 年份: '2023', 计划: 100, 实际: 95 },
    { 年份: '2024', 计划: 120, 实际: 126 },
    { 年份: '2025', 计划: 150, 实际: 148 },
    { 年份: '2026', 计划: 180, 实际: 171 },
  ];
  const plan = data.reduce((s, d) => s + d.计划, 0);
  const actual = data.reduce((s, d) => s + d.实际, 0);
  const rows = data.map(d => ({
    年份: d.年份,
    计划: d.计划,
    实际: d.实际,
    差额: d.实际 - d.计划,
    达成率: ((d.实际 / d.计划) * 100).toFixed(1) + '%',
  }));
  return (
    <Stack>
      <Section title="计划 vs 实际（亿元）">
        <Chart type="bar" data={data} x="年份" y={['计划', '实际']} unit="亿元" />
      </Section>
      <Section title="关键数字">
        <Stat label="计划合计" value={plan} unit="亿元" />
        <Stat label="实际合计" value={actual} unit="亿元" />
        <Stat label="差额（实际−计划）" value={actual - plan} unit="亿元" tone={actual - plan < 0 ? 'warning' : 'success'} />
        <Stat label="累计达成率" value={((actual / plan) * 100).toFixed(1) + '%'} />
      </Section>
      <Section title="逐年明细">
        <Table
          columns={[
            { key: '年份', title: '年份' },
            { key: '计划', title: '计划（亿元）' },
            { key: '实际', title: '实际（亿元）' },
            { key: '差额', title: '差额（亿元）' },
            { key: '达成率', title: '达成率' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
