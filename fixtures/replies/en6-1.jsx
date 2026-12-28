export default function App() {
  const contracts = [
    { name: 'Office chairs', department: 'Administration', amount: 12000 },
    { name: 'CRM upgrade', department: 'Sales', amount: 85000 },
    { name: 'Server room', department: 'IT', amount: 260000 },
    { name: 'Cleaning', department: 'Administration', amount: 64000 },
    { name: 'Ad campaign', department: 'Sales', amount: 42000 },
    { name: 'Network switches', department: 'IT', amount: 98000 },
  ];
  const [dept, setDept] = useState('All');
  const options = [
    { value: 'All', label: 'All departments' },
    { value: 'Administration', label: 'Administration' },
    { value: 'Sales', label: 'Sales' },
    { value: 'IT', label: 'IT' },
  ];
  const filtered = dept === 'All' ? contracts : contracts.filter(c => c.department === dept);
  const total = filtered.reduce((sum, c) => sum + c.amount, 0);
  const rows = filtered.map(c => ({
    Contract: c.name,
    Department: c.department,
    'Amount (USD)': c.amount,
  }));
  return (
    <Stack>
      <Select label="Department" value={dept} options={options} onChange={setDept} />
      <Stack row>
        <Stat label="Contracts" value={filtered.length} />
        <Stat label="Total value" value={total.toLocaleString()} unit="USD" />
      </Stack>
      <Table
        columns={[
          { key: 'Contract', title: 'Contract' },
          { key: 'Department', title: 'Department' },
          { key: 'Amount (USD)', title: 'Amount (USD)' },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
