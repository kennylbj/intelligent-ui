export default function App() {
  const rows = [
    { name: '部门A', balance: 1200, ret: 0.8, profit: 36, retAmt: 9.6, margin: '3.00%' },
    { name: '部门B', balance: 980, ret: 1.2, profit: 28, retAmt: 11.76, margin: '2.86%' },
    { name: '部门C', balance: 1530, ret: 0.6, profit: 45, retAmt: 9.18, margin: '2.94%' },
    { name: '部门D', balance: 760, ret: 1.5, profit: 19, retAmt: 11.4, margin: '2.50%' },
  ];
  const profitRows = rows.map(r => ({ name: r.name, profit: r.profit }));
  return (
    <Stack>
      <Section title="四部门指标对比">
        <Table
          columns={[
            { key: 'name', title: '部门' },
            { key: 'balance', title: '收入(亿元)' },
            { key: 'ret', title: '退货率(%)' },
            { key: 'retAmt', title: '退货金额(亿元)' },
            { key: 'profit', title: '利润(亿元)' },
            { key: 'margin', title: '利润/收入' },
          ]}
          rows={rows}
        />
        <Note text="部门C收入 1530 亿、利润 45 亿最高，退货率 0.6% 最低；部门D收入 760 亿、利润 19 亿最低，退货率 1.5% 最高；部门A利润/收入 3.00% 为四家最高。" tone="info" />
      </Section>
      <Section title="利润对比">
        <Chart type="bar" data={profitRows} x="name" y={['profit']} unit="亿元" />
      </Section>
    </Stack>
  );
}
