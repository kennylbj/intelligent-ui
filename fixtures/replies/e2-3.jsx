export default function App() {
  const data = [
    { name: '部门A', balance: 1200, ret: 0.8, profit: 36 },
    { name: '部门B', balance: 980, ret: 1.2, profit: 28 },
    { name: '部门C', balance: 1530, ret: 0.6, profit: 45 },
    { name: '部门D', balance: 760, ret: 1.5, profit: 19 },
  ];
  return (
    <Stack>
      <Section title="四部门指标对比">
        <Table
          columns={[
            { key: 'name', title: '部门' },
            { key: 'balance', title: '收入（亿元）' },
            { key: 'ret', title: '退货率（%）' },
            { key: 'profit', title: '利润（亿元）' },
          ]}
          rows={data}
        />
      </Section>
      <Section title="利润比较（亿元）">
        <Chart type="bar" data={data} x="name" y={['profit']} unit="亿元" />
      </Section>
    </Stack>
  );
}
