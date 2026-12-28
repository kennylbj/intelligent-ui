export default function App() {
  const rows = [
    { name: '部门A', balance: 1200, ret: '0.8%', profit: 36 },
    { name: '部门B', balance: 980, ret: '1.2%', profit: 28 },
    { name: '部门C', balance: 1530, ret: '0.6%', profit: 45 },
    { name: '部门D', balance: 760, ret: '1.5%', profit: 19 },
  ];
  const tableRows = rows.map(r => ({
    部门: r.name,
    '收入（亿元）': r.balance,
    退货率: r.ret,
    '利润（亿元）': r.profit,
  }));
  return (
    <Stack>
      <Section title="四部门指标对比">
        <Table
          columns={[
            { key: '部门', title: '部门' },
            { key: '收入（亿元）', title: '收入（亿元）' },
            { key: '退货率', title: '退货率' },
            { key: '利润（亿元）', title: '利润（亿元）' },
          ]}
          rows={tableRows}
        />
      </Section>
      <Section title="利润对比">
        <Chart type="bar" data={rows} x="name" y={['profit']} unit="亿元" />
      </Section>
    </Stack>
  );
}
