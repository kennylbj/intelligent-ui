export default function App() {
  const [year, setYear] = useState("2026");
  const data = {
    "2024": { revenue: 812, profit: 93 },
    "2025": { revenue: 905, profit: 117 },
    "2026": { revenue: 988, profit: 131 },
  };
  const cur = data[year];
  const options = ["2024", "2025", "2026"].map((y) => ({ value: y, label: `${y} 年` }));
  return (
    <Stack>
      <Select label="年份" value={year} options={options} onChange={setYear} />
      <Section title={`${year} 年`}>
        <Stack row>
          <Stat label="营收" value={cur.revenue} unit="亿元" />
          <Stat label="利润" value={cur.profit} unit="亿元" />
        </Stack>
      </Section>
    </Stack>
  );
}
