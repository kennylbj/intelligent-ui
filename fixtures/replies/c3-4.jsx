export default function App() {
  const [days, setDays] = useState(3);
  const meal = days * 100;
  const traffic = days * 80;
  return (
    <Stack>
      <Section title="出差天数">
        <Slider label="天数" value={days} onChange={setDays} min={1} max={30} step={1} unit="天" />
        <NumberInput label="天数（可直接输入）" value={days} onChange={setDays} min={1} max={30} step={1} unit="天" />
      </Section>
      <Section title="补助明细">
        <Stat label="伙食补助" value={meal} unit="元" />
        <Stat label="交通补助" value={traffic} unit="元" />
        <Stat label="补助合计" value={meal + traffic} unit="元" tone="success" />
      </Section>
      <Note text={`出差 ${days} 天：伙食补助 ${days} × 100 = ${meal} 元，交通补助 ${days} × 80 = ${traffic} 元，合计 ${meal + traffic} 元。`} />
    </Stack>
  );
}
