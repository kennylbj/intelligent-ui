export default function App() {
  const data = [
    { month: '1月', balance: 1200, add: 0 },
    { month: '2月', balance: 1230, add: 30 },
    { month: '3月', balance: 1265, add: 35 },
    { month: '4月', balance: 1290, add: 25 },
    { month: '5月', balance: 1340, add: 50 },
    { month: '6月', balance: 1388, add: 48 },
  ];
  const first = data[0].balance;
  const last = data[data.length - 1].balance;
  const adds = data.slice(1);
  return (
    <Stack>
      <Section title="贷款余额趋势（亿元）">
        <Chart type="line" data={data} x="month" y={['balance']} unit="亿元" />
      </Section>
      <Stack row>
        <Stat label="6 月末余额" value={last} unit="亿元" />
        <Stat label="半年累计增加" value={last - first} unit="亿元" />
        <Stat label="较 1 月末增幅" value={((last - first) / first * 100).toFixed(1)} unit="%" tone="success" />
      </Stack>
      <Section title="各月新增额（亿元）">
        <Chart type="bar" data={adds} x="month" y={['add']} unit="亿元" />
      </Section>
    </Stack>
  );
}
