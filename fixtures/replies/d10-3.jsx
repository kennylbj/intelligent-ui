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
  return (
    <Stack>
      <Tabs>
        <TabItem label="一季度">
          <Chart type="bar" data={q1} x="dept" y={['amount']} unit="万元" />
        </TabItem>
        <TabItem label="二季度">
          <Chart type="bar" data={q2} x="dept" y={['amount']} unit="万元" />
        </TabItem>
      </Tabs>
    </Stack>
  );
}
