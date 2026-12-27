export default function App() {
  const data = {
    '2024': { revenue: 812, profit: 93 },
    '2025': { revenue: 905, profit: 117 },
    '2026': { revenue: 988, profit: 131 },
  };
  const [year, setYear] = useState('2026');
  const cur = data[year];
  return (
    <Stack>
      <Select
        label="年份"
        value={year}
        options={Object.keys(data).map(y => ({ value: y, label: y + ' 年' }))}
        onChange={setYear}
      />
      <Section title={year + ' 年'}>
        <Stat label="营收" value={cur.revenue} unit="亿元" />
        <Stat label="利润" value={cur.profit} unit="亿元" />
      </Section>
    </Stack>
  );
}
