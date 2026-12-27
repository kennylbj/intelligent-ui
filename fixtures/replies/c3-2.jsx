export default function App() {
  const [days, setDays] = useState(3);
  const meals = 100;
  const transport = 80;
  const total = days * (meals + transport);

  return (
    <Stack>
      <Section title="出差补助">
        <Slider label="出差天数" value={days} onChange={setDays} min={1} max={30} unit="天" />
        <Stat label="伙食补助" value={days * meals} unit="元" />
        <Stat label="交通补助" value={days * transport} unit="元" />
        <Stat label="补助合计" value={total} unit="元" tone="success" />
      </Section>
      <Chart
        type="bar"
        data={[
          { 项目: '伙食补助', 金额: days * meals },
          { 项目: '交通补助', 金额: days * transport },
        ]}
        x="项目"
        y={['金额']}
        unit="元"
      />
      <Note text={`${days} 天 × （${meals} + ${transport}）= ${total} 元`} tone="info" />
    </Stack>
  );
}
