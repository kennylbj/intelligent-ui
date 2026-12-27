export default function App() {
  const data = [
    { name: '甲支行', balance: 1200, npl: 0.8, profit: 36 },
    { name: '乙支行', balance: 980, npl: 1.2, profit: 28 },
    { name: '丙支行', balance: 1530, npl: 0.6, profit: 45 },
    { name: '丁支行', balance: 760, npl: 1.5, profit: 19 },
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
      <Section title="四支行主要指标对比">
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
      <Section title="不良率比较（%）">
        <Chart type="bar" data={data} x="name" y={['npl']} unit="%" />
      </Section>
      <Note
        text="丙支行最优（利润 45 亿元、不良率 0.6%）；乙、丁不良率分别为 1.2%、1.5%，居后两位，其中丁支行利润 19 亿元最低、单位余额创利仅 2.50%，需重点关注。"
        tone="warning"
      />
    </Stack>
  );
}
