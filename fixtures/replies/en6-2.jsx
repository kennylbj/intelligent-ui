export default function App() {
  const [dept, setDept] = useState('All');
  const contracts = [
    { item: 'Office chairs', department: 'Administration', value: 12000 },
    { item: 'CRM upgrade', department: 'Sales', value: 85000 },
    { item: 'Server room', department: 'IT', value: 260000 },
    { item: 'Cleaning', department: 'Administration', value: 64000 },
    { item: 'Ad campaign', department: 'Sales', value: 42000 },
    { item: 'Network switches', department: 'IT', value: 98000 },
  ];
  const visible = dept === 'All' ? contracts : contracts.filter(c => c.department === dept);
  const total = visible.reduce((sum, c) => sum + c.value, 0);
  const rows = visible.map(c => ({
    item: c.item,
    department: c.department,
    value: '$' + c.value.toLocaleString(),
  }));
  return (
    <Stack>
      <Section title="Filter by department">
        <Select
          label="Department"
          value={dept}
          options={[
            { value: 'All', label: 'All departments' },
            { value: 'Administration', label: 'Administration' },
            { value: 'Sales', label: 'Sales' },
            { value: 'IT', label: 'IT' },
          ]}
          onChange={setDept}
        />
        <Stat label="Contracts shown" value={visible.length} />
        <Stat label="Total value" value={'$' + total.toLocaleString()} unit="USD" />
      </Section>
      <Table
        columns={[
          { key: 'item', title: 'Contract' },
          { key: 'department', title: 'Department' },
          { key: 'value', title: 'Value' },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
