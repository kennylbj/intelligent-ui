export default function App() {
  const q1 = [
    { dept: '办公', amount: 30 },
    { dept: '信贷', amount: 55 },
    { dept: '科技', amount: 42 },
  ];
  const q2 = [
    { dept: '办公', amount: 28 },
    { dept: '信贷', amount: 61 },
    { dept: '科技', amount: 47 },
  ];
  const total = (rows) => rows.reduce((s, r) => s + r.amount, 0);
  return (
    <Stack>
      <Tabs>
        <TabItem label="一季度">
          <Stack>
            <Chart type="bar" data={q1} x="dept" y={['amount']} unit="万元" />
            <Note text={`一季度合计 ${total(q1)} 万元`} tone="info" />
          </Stack>
        </TabItem>
        <TabItem label="二季度">
          <Stack>
            <Chart type="bar" data={q2} x="dept" y={['amount']} unit="万元" />
            <Note text={`二季度合计 ${total(q2)} 万元`} tone="info" />
          </Stack>
        </TabItem>
      </Tabs>
    </Stack>
  );
}
