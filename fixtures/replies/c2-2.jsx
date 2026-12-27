export default function App() {
  const [principal, setPrincipal] = useState(500000);
  const [rate, setRate] = useState(1.5);
  const [years, setYears] = useState(3);

  const annual = principal * (rate / 100);
  const interest = annual * years;
  const total = principal + interest;

  const rows = Array.from({ length: years }, (_, i) => {
    const y = i + 1;
    return {
      年份: `第 ${y} 年`,
      当年利息: annual.toFixed(2),
      累计利息: (annual * y).toFixed(2),
      年末本息合计: (principal + annual * y).toFixed(2),
    };
  });

  const columns = [
    { key: '年份', title: '年份' },
    { key: '当年利息', title: '当年利息（元）' },
    { key: '累计利息', title: '累计利息（元）' },
    { key: '年末本息合计', title: '年末本息合计（元）' },
  ];

  return (
    <Stack>
      <Section title="存款参数">
        <NumberInput label="本金" value={principal} onChange={setPrincipal} min={0} step={10000} unit="元" />
        <Slider label="年利率" value={rate} onChange={setRate} min={0.05} max={5} step={0.05} unit="%" />
        <NumberInput label="存期" value={years} onChange={setYears} min={1} max={30} step={1} unit="年" />
      </Section>

      <Section title="试算结果（单利）">
        <Stack row>
          <Stat label="到期利息" value={interest.toFixed(2)} unit="元" />
          <Stat label="本息合计" value={total.toFixed(2)} unit="元" />
          <Stat label="平均每年利息" value={annual.toFixed(2)} unit="元" />
        </Stack>
        <Note text={`计算方式：利息 = 本金 × 年利率 × 年限 = ${principal} × ${rate}% × ${years} = ${interest.toFixed(2)} 元`} tone="info" />
      </Section>

      <Section title="逐年明细">
        <Table columns={columns} rows={rows} />
      </Section>
    </Stack>
  );
}
