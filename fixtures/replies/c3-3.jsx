export default function App() {
  const [days, setDays] = useState(3);
  const [meal, setMeal] = useState(100);
  const [traffic, setTraffic] = useState(80);
  const daily = meal + traffic;
  return (
    <Stack>
      <Section title="天数与标准">
        <NumberInput label="出差天数" value={days} onChange={setDays} min={1} max={60} unit="天" />
        <Slider label="伙食补助" value={meal} onChange={setMeal} min={0} max={200} step={10} unit="元/天" />
        <Slider label="交通补助" value={traffic} onChange={setTraffic} min={0} max={200} step={10} unit="元/天" />
      </Section>
      <Section title="计算结果">
        <Stat label="每日补助" value={daily} unit="元/天" />
        <Stat label="伙食补助小计" value={days * meal} unit="元" />
        <Stat label="交通补助小计" value={days * traffic} unit="元" />
        <Stat label="补助合计" value={days * daily} unit="元" tone="success" />
        <Text content={`${days} 天 ×（${meal} + ${traffic}）元 = ${days * daily} 元`} muted />
      </Section>
      <Button label="填入报销单" primary onClick={() => ask(`请按 ${days} 天、伙食 ${meal} 元/天、交通 ${traffic} 元/天，合计 ${days * daily} 元填写差旅补助报销单`)} />
    </Stack>
  );
}
