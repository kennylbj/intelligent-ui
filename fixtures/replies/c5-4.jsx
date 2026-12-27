export default function App() {
  const [budget, setBudget] = useState(800);
  const [spent, setSpent] = useState(620);
  const rate = budget > 0 ? Math.round((spent / budget) * 1000) / 10 : 0;
  const left = Math.round((budget - spent) * 10) / 10;
  return (
    <Stack>
      <Section title="预算数">
        <NumberInput label="预算总额" value={budget} min={0} step={10} unit="万元" onChange={setBudget} />
        <NumberInput label="已支出" value={spent} min={0} step={10} unit="万元" onChange={setSpent} />
      </Section>
      <Stack direction="row">
        <Stat label="执行率" value={rate} unit="%" tone={rate > 100 ? 'danger' : rate >= 90 ? 'warning' : 'success'} />
        <Stat label="剩余金额" value={left} unit="万元" tone={left < 0 ? 'danger' : left === 0 ? 'warning' : 'success'} />
      </Stack>
    </Stack>
  );
}
