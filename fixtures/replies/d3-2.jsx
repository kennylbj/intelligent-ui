export default function App() {
  const data = [
    { name: '办公', amount: 120 },
    { name: '信贷', amount: 340 },
    { name: '科技', amount: 260 },
    { name: '后勤', amount: 80 },
  ];
  const total = data.reduce((s, d) => s + d.amount, 0);
  const rows = data
    .map(d => ({
      name: d.name,
      amount: d.amount,
      share: `${((d.amount / total) * 100).toFixed(1)}%`,
    }))
    .sort((a, b) => b.amount - a.amount);

  return (
    <Stack>
      <Section title="总览">
        <Stack row>
          <Stat label="预算合计" value={total} unit="万元" />
          <Stat label="最高部门" value="信贷" />
          <Stat label="前两名合计占比" value={`${(((340 + 260) / total) * 100).toFixed(1)}%`} />
        </Stack>
      </Section>
      <Section title="各部门占比">
        <Chart type="pie" data={data} x="name" y={['amount']} unit="万元" />
        <Table
          columns={[
            { key: 'name', title: '部门' },
            { key: 'amount', title: '预算（万元）' },
            { key: 'share', title: '占比' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
