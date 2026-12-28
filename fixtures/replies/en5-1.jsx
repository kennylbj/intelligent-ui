export default function App() {
  const rows = [
    { Department: 'A', Revenue: 1200, 'Return rate (%)': 0.8, Profit: 36 },
    { Department: 'B', Revenue: 980, 'Return rate (%)': 1.2, Profit: 28 },
    { Department: 'C', Revenue: 1530, 'Return rate (%)': 0.6, Profit: 45 },
    { Department: 'D', Revenue: 760, 'Return rate (%)': 1.5, Profit: 19 },
  ];
  const columns = [
    { key: 'Department', title: 'Department' },
    { key: 'Revenue', title: 'Revenue ($K)' },
    { key: 'Return rate (%)', title: 'Return rate (%)' },
    { key: 'Profit', title: 'Profit ($K)' },
  ];
  return (
    <Stack>
      <Section title="Department comparison">
        <Table columns={columns} rows={rows} />
      </Section>
      <Section title="Profit by department">
        <Chart type="bar" data={rows} x="Department" y={['Profit']} unit="$K" />
      </Section>
    </Stack>
  );
}
