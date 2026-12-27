export default function App() {
  const [budget, setBudget] = useState(800);
  const [spent, setSpent] = useState(620);

  const rate = budget > 0 ? (spent / budget) * 100 : 0;
  const remain = budget - spent;
  const rateTone = rate > 100 ? "danger" : rate >= 90 ? "warning" : "success";
  const remainTone = remain < 0 ? "danger" : remain / budget <= 0.1 ? "warning" : "success";

  const rows = [
    { 项目: "预算", 金额: budget },
    { 项目: "已支出", 金额: spent },
  ];

  return (
    <Stack>
      <Section title="预算参数（万元）">
        <NumberInput label="预算总额" value={budget} onChange={setBudget} min={0} step={10} unit="万元" />
        <NumberInput label="已支出" value={spent} onChange={setSpent} min={0} step={10} unit="万元" />
      </Section>
      <Section title="执行结果">
        <Stack row>
          <Stat label="预算执行率" value={rate.toFixed(1)} unit="%" tone={rateTone} />
          <Stat label="剩余金额" value={remain.toFixed(0)} unit="万元" tone={remainTone} />
        </Stack>
        {rate > 100 && <Note text="已支出超过预算，出现超支，请核查。" tone="error" />}
        {rate <= 100 && remain / budget <= 0.1 && rate > 0 && (
          <Note text="剩余额度不足预算的 10%，请关注后续支出安排。" tone="warning" />
        )}
        {rate <= 90 && remain > 0 && <Note text="预算执行进度正常，尚有可用额度。" tone="success" />}
      </Section>
      <Chart type="bar" data={rows} x="项目" y={["金额"]} unit="万元" />
    </Stack>
  );
}
