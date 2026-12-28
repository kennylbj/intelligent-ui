export default function App() {
  const q1 = [
    { department: 'Office', 'Spending (thousand USD)': 30 },
    { department: 'Sales', 'Spending (thousand USD)': 55 },
    { department: 'IT', 'Spending (thousand USD)': 42 },
  ];
  const q2 = [
    { department: 'Office', 'Spending (thousand USD)': 28 },
    { department: 'Sales', 'Spending (thousand USD)': 61 },
    { department: 'IT', 'Spending (thousand USD)': 47 },
  ];
  return (
    <Tabs>
      <TabItem label="Q1">
        <Chart type="bar" data={q1} x="department" y={['Spending (thousand USD)']} unit="k USD" />
      </TabItem>
      <TabItem label="Q2">
        <Chart type="bar" data={q2} x="department" y={['Spending (thousand USD)']} unit="k USD" />
      </TabItem>
    </Tabs>
  );
}
