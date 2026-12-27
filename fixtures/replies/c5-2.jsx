export default function App() {
  const [budget, setBudget] = useState(800);
  const [spent, setSpent] = useState(620);

  const safeBudget = budget > 0 ? budget : 1;
  const rate = spent / safeBudget * 100;
  const remaining = budget - spent;

  const tone = rate > 100 ? 'danger' : rate >= 90 ? 'warning' : 'success';
  const noteTone = rate > 100 ? 'error' : rate >= 90 ? 'warning' : 'info';
  const noteText =
    rate > 100
      ? `已支出超出预算 ${Math.abs(remaining).toFixed(1)} 万元，执行率 ${rate.toFixed(1)}%，需要关注超支。`
      : rate >= 90
      ? `执行率已达 ${rate.toFixed(1)}%，剩余 ${remaining.toFixed(1)} 万元，接近预算上限。`
      : `执行率 ${rate.toFixed(1)}%，剩余 ${remaining.toFixed(1)} 万元，预算执行进度正常。`;

  const chartRows = [
    { name: '已支出', 金额: spent },
    { name: '剩余', 金额: remaining > 0 ? remaining : 0 }
  ];

  return (
    <Stack>
      <Section title="预算与支出">
        <NumberInput label="年度预算" value={budget} onChange={setBudget} min={1} step={10} unit="万元" />
        <NumberInput label="已支出" value={spent} onChange={setSpent} min={0} step={10} unit="万元" />
      </Section>

      <Section title="执行情况">
        <Stack row>
          <Stat label="执行率" value={rate.toFixed(1)} unit="%" tone={tone} />
          <Stat label="剩余金额" value={remaining.toFixed(1)} unit="万元" tone={remaining < 0 ? 'danger' : 'default'} />
        </Stack>
        <Note text={noteText} tone={noteTone} />
      </Section>

      {remaining >= 0 && (
        <Chart type="bar" data={chartRows} x="name" y={['金额']} unit="万元" />
      )}
    </Stack>
  );
}
