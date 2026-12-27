export default function App() {
  const [days, setDays] = useState(3);
  const meal = days * 100;
  const transport = days * 80;
  return (
    <Stack>
      <Section title="差旅补助">
        <NumberInput label="出差天数" value={days} onChange={setDays} min={1} max={60} unit="天" />
        <Stat label="伙食补助（100 元/天）" value={meal} unit="元" />
        <Stat label="交通补助（80 元/天）" value={transport} unit="元" />
        <Stat label="补助合计" value={meal + transport} unit="元" tone="success" />
      </Section>
    </Stack>
  );
}
