export default function App() {
  const [principal, setPrincipal] = useState(10);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(10);

  const n = Math.max(0, Math.round(years));
  const data = [];
  for (let i = 0; i <= n; i++) {
    data.push({
      year: i + '年',
      本息: Number((principal * Math.pow(1 + rate / 100, i)).toFixed(4)),
    });
  }
  const finalAmount = principal * Math.pow(1 + rate / 100, n);
  const interest = finalAmount - principal;

  return (
    <Stack>
      <Section title="参数设置">
        <NumberInput label="本金" value={principal} onChange={setPrincipal} min={0.1} step={1} unit="万元" />
        <Slider label="年收益率" value={rate} onChange={setRate} min={0} max={20} step={0.1} unit="%" />
        <NumberInput label="年数" value={years} onChange={setYears} min={0} max={60} step={1} unit="年" />
      </Section>

      <Section title="计算结果">
        <Stack row>
          <Stat label="期末本息合计" value={finalAmount.toFixed(2)} unit="万元" />
          <Stat label="累计收益" value={interest.toFixed(2)} unit="万元" tone="success" />
        </Stack>
        <Note
          text={`按年复利 ${n} 年：${principal} × (1 + ${rate}%)^${n} = ${finalAmount.toFixed(2)} 万元`}
          tone="info"
        />
      </Section>

      <Chart type="line" data={data} x="year" y={['本息']} unit="万元" />
    </Stack>
  );
}
