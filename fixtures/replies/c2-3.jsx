export default function App() {
  const [principal, setPrincipal] = useState(500000);
  const [rate, setRate] = useState(1.5);
  const [years, setYears] = useState(3);

  const yearlyInterest = principal * rate / 100;
  const interest = yearlyInterest * years;
  const total = principal + interest;

  const detail = [];
  for (let y = 1; y <= years; y++) {
    detail.push({
      年数: `第 ${y} 年`,
      当年利息: Math.round(yearlyInterest),
      累计利息: Math.round(yearlyInterest * y),
      期末本息: Math.round(principal + yearlyInterest * y),
    });
  }

  const chartData = [
    { 项目: '本金', 金额: Math.round(principal) },
    { 项目: '利息', 金额: Math.round(interest) },
  ];

  return (
    <Stack>
      <Section title="计息参数">
        <Slider label="本金" value={principal} onChange={setPrincipal} min={10000} max={2000000} step={10000} unit="元" />
        <Slider label="年利率" value={rate} onChange={setRate} min={0.1} max={5} step={0.05} unit="%" />
        <NumberInput label="计息年限" value={years} onChange={setYears} min={1} max={30} step={1} unit="年" />
      </Section>

      <Section title="试算结果">
        <Stat label="到期利息" value={Math.round(interest)} unit="元" tone="success" />
        <Stat label="到期本息合计" value={Math.round(total)} unit="元" />
        <Text content={`计算公式：利息 = 本金 × 年利率 × 年限 = ${principal} × ${rate}% × ${years} 年`} muted />
      </Section>

      <Chart type="bar" data={chartData} x="项目" y={['金额']} unit="元" />

      <Section title="逐年明细（单利，每年利息相同）">
        <Table
          rows={detail}
          columns={[
            { key: '年数', title: '年数' },
            { key: '当年利息', title: '当年利息（元）' },
            { key: '累计利息', title: '累计利息（元）' },
            { key: '期末本息', title: '期末本息（元）' },
          ]}
        />
      </Section>

      <Note text="单利只按本金计息，利息不滚入下一期；若按复利，各年利息会逐年递增。" tone="info" />
    </Stack>
  );
}
