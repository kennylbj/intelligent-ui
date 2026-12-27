export default function App() {
  const data = [
    { name: '甲支行', balance: 1200, npl: 0.8, profit: 36 },
    { name: '乙支行', balance: 980, npl: 1.2, profit: 28 },
    { name: '丙支行', balance: 1530, npl: 0.6, profit: 45 },
  ];
  const rows = data.map(d => ({
    name: d.name,
    balance: d.balance,
    npl: d.npl,
    nplAmt: (d.balance * d.npl / 100).toFixed(2),
    profit: d.profit,
    roa: (d.profit / d.balance * 100).toFixed(2),
  }));
  return (
    <Stack>
      <Section title="三支行主要指标对比">
        <Table
          columns={[
            { key: 'name', title: '支行' },
            { key: 'balance', title: '余额（亿元）' },
            { key: 'npl', title: '不良率（%）' },
            { key: 'nplAmt', title: '不良余额（亿元）' },
            { key: 'profit', title: '利润（亿元）' },
            { key: 'roa', title: '利润/余额（%）' },
          ]}
          rows={rows}
        />
      </Section>
      <Section title="利润比较（亿元）">
        <Chart type="bar" data={data} x="name" y={['profit']} unit="亿元" />
      </Section>
      <Note
        text="丙支行利润 45 亿元最高，且不良率 0.6% 最低；乙支行不良率 1.2% 最高、利润 28 亿元最低，不良余额约 11.76 亿元，需重点关注。甲支行单位余额创利 3.00% 略高于丙支行的 2.94%。"
        tone="info"
      />
    </Stack>
  );
}
