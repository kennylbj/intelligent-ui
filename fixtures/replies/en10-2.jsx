export default function App() {
  const q1 = [
    { department: 'Office', spending: 30 },
    { department: 'Sales', spending: 55 },
    { department: 'IT', spending: 42 },
  ];
  const q2 = [
    { department: 'Office', spending: 28 },
    { department: 'Sales', spending: 61 },
    { department: 'IT', spending: 47 },
  ];
  return (
    <Stack>
      <Tabs>
        <TabItem label="Q1">
          <Chart type="bar" data={q1} x="department" y={['spending']} unit="thousand USD" />
        </TabItem>
        <TabItem label="Q2">
          <Chart type="bar" data={q2} x="department" y={['spending']} unit="thousand USD" />
        </TabItem>
      </Tabs>
    </Stack>
  );
}
