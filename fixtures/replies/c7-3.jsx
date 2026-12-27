export default function App() {
  const [people, setPeople] = useState(12);
  const [rate, setRate] = useState(80);
  const [hours, setHours] = useState(2);
  const cost = people * rate * hours;
  const perMinute = (people * rate) / 60;
  return (
    <Stack>
      <Section title="会议参数">
        <Slider label="参会人数" value={people} onChange={setPeople} min={1} max={50} step={1} unit="人" />
        <Slider label="人均时薪" value={rate} onChange={setRate} min={20} max={500} step={10} unit="元/小时" />
        <Slider label="会议时长" value={hours} onChange={setHours} min={0.5} max={8} step={0.5} unit="小时" />
      </Section>
      <Section title="成本结果">
        <Stat label="会议总成本" value={cost} unit="元" />
        <Stat label="每分钟成本" value={perMinute.toFixed(1)} unit="元/分钟" />
        <Note text={`一场 ${people} 人、${hours} 小时的会，相当于消耗 ${cost} 元人力成本。`} tone="info" />
      </Section>
    </Stack>
  );
}
