export default function App() {
  const q1 = [
    { dept: '办公', amount: 30 },
    { dept: '市场', amount: 55 },
    { dept: '科技', amount: 42 },
  ];
  const q2 = [
    { dept: '办公', amount: 28 },
    { dept: '市场', amount: 61 },
    { dept: '科技', amount: 47 },
  ];
  const sum = (rows) => rows.reduce((a, r) => a + r.amount, 0);
  return (
    <Tabs>
      <TabItem label="一季度">
        <Stack>
          <Chart type="bar" data={q1} x="dept" y={['amount']} unit="万元" />
          <Stat label="合计" value={sum(q1)} unit="万元" />
        </Stack>
      </TabItem>
      <TabItem label="二季度">
        <Stack>
          <Chart type="bar" data={q2} x="dept" y={['amount']} unit="万元" />
          <Stat label="合计" value={sum(q2)} unit="万元" />
        </Stack>
      </TabItem>
    </Tabs>
  );
}
