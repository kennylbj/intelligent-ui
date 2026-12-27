export default function App() {
  const rows = [
    { name: '甲支行', balance: 1200, npl: 0.8, profit: 36 },
    { name: '乙支行', balance: 980, npl: 1.2, profit: 28 },
    { name: '丙支行', balance: 1530, npl: 0.6, profit: 45 },
  ];
  return (
    <Stack>
      <Section title="三支行指标对比">
        <Table
          columns={[
            { key: 'name', title: '支行' },
            { key: 'balance', title: '余额（亿元）' },
            { key: 'npl', title: '不良率（%）' },
            { key: 'profit', title: '利润（亿元）' },
          ]}
          rows={rows}
        />
      </Section>
      <Section title="利润对比">
        <Chart type="bar" data={rows} x="name" y={['profit']} unit="亿元" />
      </Section>
      <Note
        text="丙支行规模、利润最高，且不良率最低，整体领先；甲支行居中；乙支行规模、利润最低且不良率最高。"
        tone="info"
      />
    </Stack>
  );
}
