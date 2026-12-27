export default function App() {
  const [principal, setPrincipal] = useState(10);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(10);

  const data = [];
  for (let i = 1; i <= years; i++) {
    data.push({
      year: `第${i}年`,
      amount: Number((principal * Math.pow(1 + rate / 100, i)).toFixed(2)),
    });
  }
  const final = principal * Math.pow(1 + rate / 100, years);

  return (
    <Stack>
      <Section title="参数">
        <NumberInput label="本金" value={principal} min={1} step={1} unit="万元" onChange={setPrincipal} />
        <Slider label="年收益率" value={rate} min={0} max={20} step={0.1} unit="%" onChange={setRate} />
        <NumberInput label="年数" value={years} min={1} max={50} step={1} unit="年" onChange={setYears} />
      </Section>
      <Section title="结果">
        <Stat label={`${years} 年末本息`} value={final.toFixed(2)} unit="万元" />
        <Chart type="line" data={data} x="year" y={["amount"]} unit="万元" />
      </Section>
    </Stack>
  );
}
