export default function App() {
  const [budget, setBudget] = useState(800);
  const [spent, setSpent] = useState(620);
  const rate = budget > 0 ? (spent / budget) * 100 : 0;
  const left = budget - spent;
  const tone = rate > 100 ? 'danger' : rate >= 90 ? 'warning' : undefined;
  return (
    <Stack>
      <Section title="预算执行情况（万元）">
        <NumberInput label="预算" value={budget} onChange={setBudget} min={0} step={10} unit="万元" />
        <NumberInput label="已支出" value={spent} onChange={setSpent} min={0} step={10} unit="万元" />
      </Section>
      <Stack row>
        <Stat label="执行率" value={rate.toFixed(1)} unit="%" tone={tone} />
        <Stat
          label={left < 0 ? "超支金额" : "剩余金额"}
          value={Math.abs(left).toFixed(0)}
          unit="万元"
          tone={left < 0 ? "danger" : undefined}
        />
      </Stack>
      <Progress label="预算执行进度" value={Math.min(rate, 100)} max={100} unit="%" tone={tone} />
      <Text
        muted
        content={
          left < 0
            ? `已超出预算 ${Math.abs(left)} 万元，需说明原因或追加预算。`
            : `预算还剩 ${left} 万元，尚未支出。`
        }
      />
    </Stack>
  );
}
