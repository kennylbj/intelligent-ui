export default function App() {
  const [budget, setBudget] = useState(800);
  const [spent, setSpent] = useState(620);
  const rate = budget > 0 ? (spent / budget) * 100 : 0;
  const remain = budget - spent;
  const over = remain < 0;
  return (
    <Stack>
      <Section title="预算数据（万元）">
        <NumberInput label="预算" value={budget} onChange={setBudget} min={0} step={10} unit="万元" />
        <NumberInput label="已支出" value={spent} onChange={setSpent} min={0} step={10} unit="万元" />
      </Section>
      <Section title="执行情况">
        <Stack row>
          <Stat label="执行率" value={rate.toFixed(1)} unit="%" tone={rate > 100 ? "danger" : rate >= 90 ? "warning" : "success"} />
          <Stat label="剩余金额" value={Math.abs(remain).toFixed(1)} unit={over ? "万元（已超支）" : "万元"} tone={over ? "danger" : undefined} />
        </Stack>
        {over && <Note text={`已超支 ${Math.abs(remain).toFixed(1)} 万元，请核减支出或追加预算。`} tone="error" />}
        {!over && rate >= 90 && <Note text="预算执行率已达 90% 以上，剩余额度有限，请关注后续支出。" tone="warning" />}
        {!over && rate < 90 && <Note text="预算执行正常，尚有可用额度。" tone="info" />}
      </Section>
    </Stack>
  );
}
