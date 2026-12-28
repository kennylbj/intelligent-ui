export default function App() {
  const [overdueOnly, setOverdueOnly] = useState(false);
  const tasks = [
    { Task: 'Update the handbook', Status: 'Overdue' },
    { Task: 'Renew the licences', Status: 'On time' },
    { Task: 'Clean up permissions', Status: 'Overdue' },
    { Task: 'Archive the files', Status: 'On time' },
    { Task: 'Inspect the systems', Status: 'On time' },
  ];
  const rows = overdueOnly ? tasks.filter(t => t.Status === 'Overdue') : tasks;
  return (
    <Stack>
      <Switch label="Show only overdue tasks" value={overdueOnly} onChange={setOverdueOnly} />
      <Table columns={[{ key: 'Task', title: 'Task' }, { key: 'Status', title: 'Status' }]} rows={rows} />
    </Stack>
  );
}
