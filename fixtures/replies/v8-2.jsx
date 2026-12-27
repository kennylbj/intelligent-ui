export default function App() {
  const data = {
    "2024": { revenue: 812, profit: 93 },
    "2025": { revenue: 905, profit: 117 },
    "2026": { revenue: 988, profit: 131 },
  };
  const [year, setYear] = useState("2026");
  const d = data[year];

  return (
    <Stack>
      <Section title="年度业绩（亿元）">
        <Select
          label="年份"
          value={year}
          options={Object.keys(data).map((y) => ({ value: y, label: `${y} 年` }))}
          onChange={setYear}
        />
        <Stack row>
          <Stat label="营收" value={d.revenue} unit="亿元" />
          <Stat label="利润" value={d.profit} unit="亿元" />
        </Stack>
        <Text content={`${year} 年：营收 ${d.revenue} 亿元，利润 ${d.profit} 亿元。`} muted />
      </Section>
    </Stack>
  );
}
