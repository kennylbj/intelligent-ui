export default function App() {
  const data = [
    { month: '1月', balance: 1200 },
    { month: '2月', balance: 1230 },
    { month: '3月', balance: 1265 },
    { month: '4月', balance: 1290 },
    { month: '5月', balance: 1340 },
    { month: '6月', balance: 1388 },
  ];
  return (
    <Chart type="line" data={data} x="month" y={['balance']} unit="亿元" />
  );
}
