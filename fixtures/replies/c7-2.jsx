export default function App() {
  const [people, setPeople] = useState(12);
  const [rate, setRate] = useState(80);
  const [hours, setHours] = useState(2);

  const total = people * rate * hours;
  const data = Array.from({ length: 16 }, (_, i) => {
    const h = (i + 1) * 0.5;
    return { 时长: h + ' 小时', 成本: people * rate * h };
  });

  return (
    <Stack>
      <Section title="参数">
        <Slider label="参会人数" value={people} onChange={setPeople} min={1} max={50} unit="人" />
        <Slider label="人均时薪" value={rate} onChange={setRate} min={20} max={500} step={10} unit="元" />
        <Slider label="时长" value={hours} onChange={setHours} min={0.5} max={8} step={0.5} unit="小时" />
      </Section>
      <Section title="会议成本">
        <Stat label="总成本" value={total} unit="元" />
        <Stat label="人均成本" value={total / people} unit="元" />
        <Stat label="每人每小时" value={rate} unit="元" />
      </Section>
      <Note text={`${people} 人 × ${rate} 元/小时 × ${hours} 小时 = ${total} 元；时长每压缩一半，成本就减半。`} />
      <Chart type="bar" data={data} x="时长" y={['成本']} unit="元" />
    </Stack>
  );
}
