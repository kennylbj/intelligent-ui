export default function App() {
  const data = [
    { name: '办公', budget: 120 },
    { name: '市场', budget: 340 },
    { name: '科技', budget: 260 },
    { name: '后勤', budget: 80 },
  ];
  const total = data.reduce((sum, item) => sum + item.budget, 0);
  const rows = data.map(item => ({
    ...item,
    share: `${(item.budget / total * 100).toFixed(1)}%`,
  }));

  return (
    <Stack>
      <Section title="预算总览">
        <Stat label="预算合计" value={total} unit="万元" />
        <Chart type="pie" data={rows} x="name" y={['budget']} unit="万元" />
      </Section>
      <Section title="各部门占比明细">
        <Table
          columns={[
            { key: 'name', title: '部门' },
            { key: 'budget', title: '预算（万元）' },
            { key: 'share', title: '占比' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
