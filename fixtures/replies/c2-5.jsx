export default function App() {
  const [principal, setPrincipal] = useState(500000);
  const [rate, setRate] = useState(1.5);
  const [years, setYears] = useState(3);

  const interest = principal * (rate / 100) * years;
  const total = principal + interest;
  const yearly = Array.from({ length: years }, (_, i) => ({
    年份: `第${i + 1}年`,
    累计利息: Math.round(principal * (rate / 100) * (i + 1)),
  }));

  return (
    <Stack>
      <Section title="参数设置">
        <Slider label="本金" value={principal} onChange={setPrincipal} min={10000} max={2000000} step={10000} unit="元" />
        <Slider label="年利率" value={rate} onChange={setRate} min={0.1} max={5} step={0.05} unit="%" />
        <Slider label="计息年限" value={years} onChange={setYears} min={1} max={10} step={1} unit="年" />
      </Section>
      <Section title="试算结果（单利）">
        <Stack row>
          <Stat label="到期利息" value={interest.toFixed(2)} unit="元" />
          <Stat label="到期本息合计" value={total.toFixed(2)} unit="元" />
        </Stack>
        <Note text={`利息 = ${principal} × ${rate}% × ${years} = ${interest.toFixed(2)} 元`} tone="info" />
      </Section>
      <Chart type="bar" data={yearly} x="年份" y={["累计利息"]} unit="元" />
    </Stack>
  );
}
