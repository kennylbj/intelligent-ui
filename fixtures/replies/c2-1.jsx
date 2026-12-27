export default function App() {
  const [principal, setPrincipal] = useState(500000);
  const [rate, setRate] = useState(1.5);
  const [years, setYears] = useState(3);

  const interest = principal * (rate / 100) * years;
  const total = principal + interest;

  const rows = [];
  for (let i = 1; i <= years; i++) {
    const cum = principal * (rate / 100) * i;
    rows.push({
      年份: `第 ${i} 年`,
      当年利息: Math.round(principal * (rate / 100)),
      累计利息: Math.round(cum),
      本息合计: Math.round(principal + cum),
    });
  }

  const chartData = rows.map(r => ({ 年份: r.年份, 累计利息: r.累计利息 }));

  return (
    <Stack>
      <Section title="存款参数">
        <NumberInput label="本金" value={principal} onChange={setPrincipal} min={1000} step={10000} unit="元" />
        <Slider label="本金" value={principal} onChange={setPrincipal} min={10000} max={2000000} step={10000} unit="元" />
        <Slider label="年利率" value={rate} onChange={setRate} min={0.1} max={5} step={0.05} unit="%" />
        <Slider label="存款年限" value={years} onChange={setYears} min={1} max={10} step={1} unit="年" />
      </Section>

      <Section title="试算结果">
        <Stack row>
          <Stat label="利息" value={Math.round(interest).toLocaleString()} unit="元" tone="success" />
          <Stat label="本息合计" value={Math.round(total).toLocaleString()} unit="元" />
          <Stat label="利息占比" value={(interest / total * 100).toFixed(2)} unit="%" />
        </Stack>
        <Note text={`单利公式：利息 = ${principal.toLocaleString()} × ${rate}% × ${years} = ${Math.round(interest).toLocaleString()} 元`} tone="info" />
      </Section>

      <Section title="逐年明细">
        <Table
          columns={[
            { key: '年份', title: '年份' },
            { key: '当年利息', title: '当年利息（元）' },
            { key: '累计利息', title: '累计利息（元）' },
            { key: '本息合计', title: '本息合计（元）' },
          ]}
          rows={rows}
        />
        <Chart type="bar" data={chartData} x="年份" y={['累计利息']} unit="元" />
      </Section>
    </Stack>
  );
}
