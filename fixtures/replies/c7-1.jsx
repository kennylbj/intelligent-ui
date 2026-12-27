export default function App() {
  const [people, setPeople] = useState(12);
  const [rate, setRate] = useState(80);
  const [hours, setHours] = useState(2);
  const total = people * rate * hours;
  const perHour = people * rate;
  const curve = [];
  for (let h = 0.5; h <= 6.01; h += 0.5) {
    curve.push({ 时长: `${h} 小时`, 成本: people * rate * h });
  }
  return (
    <Stack>
      <Section title="会议参数">
        <Slider label="参会人数" value={people} onChange={setPeople} min={1} max={50} step={1} unit="人" />
        <Slider label="人均时薪" value={rate} onChange={setRate} min={20} max={300} step={5} unit="元" />
        <Slider label="会议时长" value={hours} onChange={setHours} min={0.5} max={8} step={0.5} unit="小时" />
      </Section>
      <Section title="成本结果">
        <Stat label="总成本" value={total} unit="元" />
        <Stat label="每小时成本" value={perHour} unit="元" />
        <Note text={`${people} 人 × ${rate} 元/时 × ${hours} 小时 = ${total} 元`} tone="info" />
      </Section>
      <Chart type="line" data={curve} x="时长" y={['成本']} unit="元" />
    </Stack>
  );
}
