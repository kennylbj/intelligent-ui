export default function App() {
  const [days, setDays] = useState(3);
  const meals = days * 60;
  const transport = days * 25;
  return (
    <Stack>
      <Section title="Travel allowance">
        <NumberInput label="Days" value={days} min={1} max={60} onChange={setDays} unit="days" />
        <Stat label="Meals" value={meals} unit="USD" />
        <Stat label="Local transport" value={transport} unit="USD" />
        <Stat label="Total" value={meals + transport} unit="USD" tone="success" />
      </Section>
      <Note text={`${days} days × $60 meals + ${days} days × $25 transport = $${meals + transport}`} tone="info" />
    </Stack>
  );
}
