export default function App() {
  const data = [
    { name: '甲支行', balance: 1200, npl: 0.8, profit: 36 },
    { name: '乙支行', balance: 980, npl: 1.2, profit: 28 },
    { name: '丙支行', balance: 1530, npl: 0.6, profit: 45 },
    { name: '丁支行', balance: 760, npl: 1.5, profit: 19 },
  ];
  return (
    <Stack>
      <Section title="四支行指标对比">
        <Table
          columns={[
            { key: 'name', title: '支行' },
            { key: 'balance', title: '余额（亿元）' },
            { key: 'npl', title: '不良率（%）' },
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
