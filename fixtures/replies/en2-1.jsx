export default function App() {
  const [days, setDays] = useState(3);
  const mealsRate = 60;
  const transportRate = 25;
  const rows = [
    { item: 'Meals', rate: mealsRate, days, amount: mealsRate * days },
    { item: 'Local transport', rate: transportRate, days, amount: transportRate * days },
  ];
  return (
    <Stack>
      <Section title="Travel allowance">
        <NumberInput label="Days" value={days} onChange={setDays} min={1} step={1} unit="days" />
        <Stat label="Meals" value={mealsRate * days} unit="USD" />
        <Stat label="Local transport" value={transportRate * days} unit="USD" />
        <Stat label="Total" value={(mealsRate + transportRate) * days} unit="USD" tone="success" />
      </Section>
      <Table
        columns={[
          { key: 'item', title: 'Item' },
          { key: 'rate', title: 'Daily rate (USD)' },
          { key: 'days', title: 'Days' },
          { key: 'amount', title: 'Amount (USD)' },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
