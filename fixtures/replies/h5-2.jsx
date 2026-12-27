export default function App() {
  const [principal, setPrincipal] = useState(10);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(10);

  const r = rate / 100;
  const rows = [{ year: "起点", amount: Number(principal.toFixed(2)) }];
  for (let i = 1; i <= years; i++) {
    rows.push({ year: `${i}年`, amount: Number((principal * Math.pow(1 + r, i)).toFixed(2)) });
  }
  const final = principal * Math.pow(1 + r, years);
  const interest = final - principal;
  const multiple = Math.pow(1 + r, years);

  return (
    <Stack>
      <Section title="参数">
        <Slider label="本金" value={principal} min={1} max={100} step={1} unit="万元" onChange={setPrincipal} />
        <Slider label="年收益率" value={rate} min={0} max={20} step={0.5} unit="%" onChange={setRate} />
        <Slider label="年限" value={years} min={1} max={30} step={1} unit="年" onChange={setYears} />
      </Section>
      <Section title="计算结果">
        <Stat label={`${years} 年后期末本息`} value={final.toFixed(2)} unit="万元" />
        <Stat label="累计利息" value={interest.toFixed(2)} unit="万元" tone="success" />
        <Stat label="本息倍数" value={multiple.toFixed(2)} unit="倍" />
      </Section>
      <Section title="每年年末本息（万元）">
        <Chart type="line" data={rows} x="year" y={["amount"]} unit="万元" />
      </Section>
    </Stack>
  );
}
