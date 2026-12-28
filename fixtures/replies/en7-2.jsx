export default function App() {
  const [overdueOnly, setOverdueOnly] = useState(false);
  const tasks = [
    { Task: 'Update the handbook', Status: 'Overdue' },
    { Task: 'Renew the licences', Status: 'On time' },
    { Task: 'Clean up permissions', Status: 'Overdue' },
    { Task: 'Archive the files', Status: 'On time' },
    { Task: 'Inspect the systems', Status: 'On time' },
  ];
  const rows = overdueOnly ? tasks.filter((t) => t.Status === 'Overdue') : tasks;
  const overdue = tasks.filter((t) => t.Status === 'Overdue').length;
  return (
    <Stack>
      <Section title="Open tasks">
        <Switch label="Show only overdue" value={overdueOnly} onChange={setOverdueOnly} />
        <Stat label="Overdue tasks" value={overdue} unit={`of ${tasks.length}`} tone={overdue > 0 ? 'warning' : 'success'} />
        <Table columns={[{ key: 'Task', title: 'Task' }, { key: 'Status', title: 'Status' }]} rows={rows} />
      </Section>
    </Stack>
  );
}
