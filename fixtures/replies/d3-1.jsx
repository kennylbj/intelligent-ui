export default function App() {
  const data = [
    { name: '市场', amount: 340 },
    { name: '科技', amount: 260 },
    { name: '办公', amount: 120 },
    { name: '后勤', amount: 80 },
  ];
  const total = data.reduce((s, d) => s + d.amount, 0);
  const rows = data.map((d) => ({
    name: d.name,
    amount: d.amount,
    share: ((d.amount / total) * 100).toFixed(1) + '%',
  }));
  return (
    <Stack>
      <Stat label="预算总额" value={total} unit="万元" />
      <Chart type="pie" data={data} x="name" y={['amount']} unit="万元" />
      <Table
        columns={[
          { key: 'name', title: '部门' },
          { key: 'amount', title: '预算（万元）' },
          { key: 'share', title: '占比' },
        ]}
        rows={rows}
      />
      <Note text="市场与科技合计 600 万元，占总额的 75%，是预算的主要投向；办公与后勤合计 200 万元。" tone="info" />
    </Stack>
  );
}
