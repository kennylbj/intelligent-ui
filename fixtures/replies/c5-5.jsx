export default function App() {
  const [budget, setBudget] = useState(800);
  const [spent, setSpent] = useState(620);
  const remaining = Math.round((budget - spent) * 100) / 100;
  const rate = budget > 0 ? (spent / budget) * 100 : 0;
  const rateTone = rate > 100 ? 'danger' : rate >= 80 ? 'warning' : 'success';
  const restTone = remaining < 0 ? 'danger' : 'success';

  return (
    <Stack>
      <Section title="预算执行">
        <NumberInput label="预算总额" value={budget} onChange={setBudget} min={0} step={10} unit="万元" />
        <NumberInput label="已支出" value={spent} onChange={setSpent} min={0} step={10} unit="万元" />
      </Section>
      <Section title="执行情况">
        <Stat label="执行率" value={rate.toFixed(1) + '%'} tone={rateTone} />
        <Stat label="剩余金额" value={remaining.toLocaleString('zh-CN')} unit="万元" tone={restTone} />
        {remaining < 0 && <Note text={'已超出预算 ' + Math.abs(remaining).toLocaleString('zh-CN') + ' 万元'} tone="error" />}
        {budget <= 0 && <Note text="预算总额需大于 0 才能计算执行率" tone="warning" />}
      </Section>
    </Stack>
  );
}
