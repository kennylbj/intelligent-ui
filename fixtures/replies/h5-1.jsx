export default function App() {
  const [principal, setPrincipal] = useState(10);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(10);

  const r = rate / 100;
  const data = [];
  for (let i = 1; i <= years; i++) {
    data.push({
      year: `${i}年`,
      balance: Number((principal * Math.pow(1 + r, i)).toFixed(4)),
    });
  }
  const final = principal * Math.pow(1 + r, years);
  const interest = final - principal;
  const simple = principal * r * years;

  return (
    <Stack>
      <Section title="参数设置">
        <NumberInput label="本金" value={principal} onChange={setPrincipal} min={0.1} step={0.5} unit="万元" />
        <Slider label="年收益率" value={rate} onChange={setRate} min={0} max={20} step={0.1} unit="%" />
        <Slider label="投资年数" value={years} onChange={setYears} min={1} max={50} step={1} unit="年" />
      </Section>

      <Section title="结果">
        <Stack row>
          <Stat label="期末本息" value={final.toFixed(2)} unit="万元" />
          <Stat label="累计利息" value={interest.toFixed(2)} unit="万元" tone="success" />
          <Stat label="同期单利利息" value={simple.toFixed(2)} unit="万元" />
          <Stat label="复利多赚" value={(interest - simple).toFixed(2)} unit="万元" tone="warning" />
        </Stack>
        <Note text={`公式：期末本息 = 本金 × (1 + 年收益率)^年数 = ${principal} × (1 + ${rate}%)^${years} = ${final.toFixed(2)} 万元`} tone="info" />
      </Section>

      <Section title="每年末本息走势">
        <Chart type="line" data={data} x="year" y={['balance']} unit="万元" />
      </Section>
    </Stack>
  );
}
