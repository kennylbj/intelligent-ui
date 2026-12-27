export default function App() {
  const [principal, setPrincipal] = useState(10);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(10);

  const r = rate / 100;
  const rows = [];
  for (let i = 0; i <= years; i++) {
    rows.push({
      year: `${i}年`,
      amount: Number((principal * Math.pow(1 + r, i)).toFixed(4)),
    });
  }
  const end = principal * Math.pow(1 + r, years);
  const gain = end - principal;
  const totalRate = principal > 0 ? (gain / principal) * 100 : 0;

  return (
    <Stack>
      <Section title="参数">
        <NumberInput label="本金" value={principal} onChange={setPrincipal} min={1} max={1000} step={1} unit="万元" />
        <Slider label="年收益率" value={rate} onChange={setRate} min={0} max={20} step={0.1} unit="%" />
        <Slider label="年数" value={years} onChange={setYears} min={1} max={40} step={1} unit="年" />
      </Section>

      <Section title="计算结果">
        <Stat label={`${years} 年末金额`} value={end.toFixed(2)} unit="万元" />
        <Stat label="累计收益" value={gain.toFixed(2)} unit="万元" />
        <Stat label="累计收益率" value={totalRate.toFixed(2)} unit="%" />
      </Section>

      <Section title="每年末本息（万元）">
        <Chart type="line" data={rows} x="year" y={['amount']} unit="万元" />
      </Section>

      <Note text={`公式：期末金额 = 本金 × (1 + 年收益率)^年数。按当前参数，${years} 年后本息为 ${end.toFixed(2)} 万元。`} />
    </Stack>
  );
}
