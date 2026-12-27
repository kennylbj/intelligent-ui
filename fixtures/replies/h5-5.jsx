export default function App() {
  const [principal, setPrincipal] = useState(10);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(10);

  const n = Math.max(0, Math.round(years));
  const r = rate / 100;
  const rows = [];
  for (let i = 0; i <= n; i++) {
    rows.push({ year: `第${i}年`, amount: Number((principal * Math.pow(1 + r, i)).toFixed(2)) });
  }
  const final = principal * Math.pow(1 + r, n);

  return (
    <Stack>
      <Section title="参数">
        <NumberInput label="本金" value={principal} onChange={setPrincipal} min={1} step={1} unit="万元" />
        <Slider label="年收益率" value={rate} onChange={setRate} min={0} max={20} step={0.1} unit="%" />
        <Slider label="年限" value={years} onChange={setYears} min={1} max={40} step={1} unit="年" />
      </Section>
      <Section title="每年末本息（万元）">
        <Chart type="line" data={rows} x="year" y={["amount"]} unit="万元" />
      </Section>
      <Stat label={`第 ${n} 年末本息合计`} value={final.toFixed(2)} unit="万元" tone="success" />
    </Stack>
  );
}
