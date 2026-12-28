export default function App() {
  const data = [
    { month: 'January', Sales: 1200 },
    { month: 'February', Sales: 1230 },
    { month: 'March', Sales: 1265 },
    { month: 'April', Sales: 1290 },
    { month: 'May', Sales: 1340 },
    { month: 'June', Sales: 1388 },
  ];
  return (
    <Stack>
      <Chart type="line" data={data} x="month" y={['Sales']} unit="thousand USD" />
      <Section title="Summary">
        <Stat label="January to June change" value={1388 - 1200} unit="thousand USD" tone="success" />
        <Stat label="Growth" value={((1388 - 1200) / 1200 * 100).toFixed(1)} unit="%" tone="success" />
      </Section>
    </Stack>
  );
}
