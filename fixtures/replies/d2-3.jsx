export default function App() {
  const rows = [
    { name: '部门A', balance: 1200, ret: 0.8, profit: 36 },
    { name: '部门B', balance: 980, ret: 1.2, profit: 28 },
    { name: '部门C', balance: 1530, ret: 0.6, profit: 45 },
  ];
  return (
    <Stack>
      <Section title="三部门指标对比">
        <Table
          columns={[
            { key: 'name', title: '部门' },
            { key: 'balance', title: '收入（亿元）' },
            { key: 'ret', title: '退货率（%）' },
            { key: 'profit', title: '利润（亿元）' },
          ]}
          rows={rows}
        />
      </Section>
      <Section title="利润对比">
        <Chart type="bar" data={rows} x="name" y={['profit']} unit="亿元" />
      </Section>
      <Note
        text="部门C规模、利润最高，且退货率最低，整体领先；部门A居中；部门B规模、利润最低且退货率最高。"
        tone="info"
      />
    </Stack>
  );
}
