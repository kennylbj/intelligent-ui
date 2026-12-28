export default function App() {
  const data = [
    { month: 'January', sales: 1200 },
    { month: 'February', sales: 1230 },
    { month: 'March', sales: 1265 },
    { month: 'April', sales: 1290 },
    { month: 'May', sales: 1340 },
    { month: 'June', sales: 1388 },
  ];
  return (
    <Chart
      type="line"
      data={data}
      x="month"
      y={['sales']}
      unit="thousand USD"
    />
  );
}
