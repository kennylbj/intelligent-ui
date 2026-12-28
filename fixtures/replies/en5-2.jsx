export default function App() {
  const data = [
    { Department: 'Department A', Revenue: 1200, 'Return rate': '0.8%', Profit: 36 },
    { Department: 'Department B', Revenue: 980, 'Return rate': '1.2%', Profit: 28 },
    { Department: 'Department C', Revenue: 1530, 'Return rate': '0.6%', Profit: 45 },
    { Department: 'Department D', Revenue: 760, 'Return rate': '1.5%', Profit: 19 },
  ];
  return (
    <Stack>
      <Section title="Department comparison">
        <Table
          columns={[
            { key: 'Department', title: 'Department' },
            { key: 'Revenue', title: 'Revenue (thousand USD)' },
            { key: 'Return rate', title: 'Return rate' },
            { key: 'Profit', title: 'Profit (thousand USD)' },
          ]}
          rows={data}
        />
      </Section>
      <Chart type="bar" data={data} x="Department" y={['Profit']} unit="thousand USD" />
    </Stack>
  );
}
