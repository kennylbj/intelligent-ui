export default function App() {
  const data = [
    { month: '1月', balance: 1200 },
    { month: '2月', balance: 1230 },
    { month: '3月', balance: 1265 },
    { month: '4月', balance: 1290 },
    { month: '5月', balance: 1340 },
    { month: '6月', balance: 1388 },
  ];
  const first = data[0].balance;
  const last = data[data.length - 1].balance;
  return (
    <Stack>
      <Chart type="line" data={data} x="month" y={['balance']} unit="亿元" />
      <Stack row>
        <Stat label="6月末余额" value={last} unit="亿元" />
        <Stat label="累计增加" value={last - first} unit="亿元" tone="success" />
        <Stat label="累计增幅" value={((last - first) / first * 100).toFixed(1)} unit="%" tone="success" />
      </Stack>
    </Stack>
  );
}
