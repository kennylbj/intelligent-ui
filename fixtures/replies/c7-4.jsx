export default function App() {
  const [people, setPeople] = useState(12);
  const [rate, setRate] = useState(80);
  const [hours, setHours] = useState(2);
  return (
    <Stack>
      <Section title="会议参数">
        <Slider label="参会人数" value={people} onChange={setPeople} min={1} max={50} step={1} unit="人" />
        <Slider label="人均时薪" value={rate} onChange={setRate} min={20} max={500} step={10} unit="元/小时" />
        <Slider label="时长" value={hours} onChange={setHours} min={0.5} max={8} step={0.5} unit="小时" />
      </Section>
      <Section title="会议成本">
        <Stat label="总成本" value={people * rate * hours} unit="元" />
      </Section>
    </Stack>
  );
}
