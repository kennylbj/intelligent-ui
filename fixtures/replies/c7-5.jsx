export default function App() {
  const [people, setPeople] = useState(12);
  const [wage, setWage] = useState(80);
  const [hours, setHours] = useState(2);
  const total = people * wage * hours;
  return (
    <Stack>
      <Section title="会议参数">
        <Slider label="参会人数" value={people} onChange={setPeople} min={1} max={50} step={1} unit="人" />
        <Slider label="人均时薪" value={wage} onChange={setWage} min={20} max={500} step={5} unit="元/小时" />
        <Slider label="时长" value={hours} onChange={setHours} min={0.5} max={8} step={0.5} unit="小时" />
        <Text content={`${people} 人 × ${wage} 元/小时 × ${hours} 小时`} muted />
        <Stat label="会议总成本" value={total.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} unit="元" tone="warning" />
      </Section>
    </Stack>
  );
}
