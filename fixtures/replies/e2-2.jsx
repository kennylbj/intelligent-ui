export default function App() {
  const rows = [
    { name: '甲支行', balance: 1200, npl: 0.8, profit: 36, nplAmt: 9.6, margin: '3.00%' },
    { name: '乙支行', balance: 980, npl: 1.2, profit: 28, nplAmt: 11.76, margin: '2.86%' },
    { name: '丙支行', balance: 1530, npl: 0.6, profit: 45, nplAmt: 9.18, margin: '2.94%' },
    { name: '丁支行', balance: 760, npl: 1.5, profit: 19, nplAmt: 11.4, margin: '2.50%' },
  ];
  const profitRows = rows.map(r => ({ name: r.name, profit: r.profit }));
  return (
    <Stack>
      <Section title="四支行指标对比">
        <Table
          columns={[
            { key: 'name', title: '支行' },
            { key: 'balance', title: '余额(亿元)' },
            { key: 'npl', title: '不良率(%)' },
            { key: 'nplAmt', title: '不良余额(亿元)' },
            { key: 'profit', title: '利润(亿元)' },
            { key: 'margin', title: '利润/余额' },
          ]}
          rows={rows}
        />
        <Note text="丙支行余额 1530 亿、利润 45 亿最高，不良率 0.6% 最低；丁支行余额 760 亿、利润 19 亿最低，不良率 1.5% 最高；甲支行利润/余额 3.00% 为四家最高。" tone="info" />
      </Section>
      <Section title="利润对比">
        <Chart type="bar" data={profitRows} x="name" y={['profit']} unit="亿元" />
      </Section>
    </Stack>
  );
}
