export default function App() {
  const rows = [
    { name: '甲支行', balance: 1200, npl: '0.8%', profit: 36 },
    { name: '乙支行', balance: 980, npl: '1.2%', profit: 28 },
    { name: '丙支行', balance: 1530, npl: '0.6%', profit: 45 },
    { name: '丁支行', balance: 760, npl: '1.5%', profit: 19 },
  ];
  const tableRows = rows.map(r => ({
    支行: r.name,
    '余额（亿元）': r.balance,
    不良率: r.npl,
    '利润（亿元）': r.profit,
  }));
  return (
    <Stack>
      <Section title="四支行指标对比">
        <Table
          columns={[
            { key: '支行', title: '支行' },
            { key: '余额（亿元）', title: '余额（亿元）' },
            { key: '不良率', title: '不良率' },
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
