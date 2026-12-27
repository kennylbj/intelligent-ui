export default function App() {
  const data = [
    { name: '办公', value: 120 },
    { name: '信贷', value: 340 },
    { name: '科技', value: 260 },
    { name: '后勤', value: 80 },
  ];
  const total = data.reduce((s, d) => s + d.value, 0);
  const rows = data.map(d => ({ name: d.name, amount: d.value, pct: (d.value / total * 100).toFixed(1) + '%' }));
  return (
    <Stack>
      <Section title="预算结构">
        <Stat label="预算合计" value={total} unit="万元" />
        <Table
          columns={[{ key: 'name', title: '部门' }, { key: 'amount', title: '预算(万元)' }, { key: 'pct', title: '占比' }]}
          rows={rows}
        />
      </Section>
      <Chart type="pie" data={data} x="name" y={['value']} unit="万元" />
    </Stack>
  );
}
