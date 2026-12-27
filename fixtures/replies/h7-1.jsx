export default function App() {
  const tasks = ["写方案", "做预算", "招标", "签合同", "验收"];
  const STATUSES = ["未开始", "进行中", "完成"];
  const [status, setStatus] = useState({});

  const current = (t) => status[t] || "未开始";
  const counts = { 未开始: 0, 进行中: 0, 完成: 0 };
  tasks.forEach((t) => {
    counts[current(t)] += 1;
  });
  const percent = Math.round((counts["完成"] / tasks.length) * 100);
  const options = STATUSES.map((s) => ({ value: s, label: s }));
  const pie = STATUSES.map((s) => ({ name: s, count: counts[s] }));

  return (
    <Stack>
      <Section title="进度总览">
        <Stack row>
          <Stat label="未开始" value={counts["未开始"]} unit="项" />
          <Stat label="进行中" value={counts["进行中"]} unit="项" tone="warning" />
          <Stat label="完成" value={counts["完成"]} unit="项" tone="success" />
          <Stat label="完成率" value={percent} unit="%" tone="success" />
        </Stack>
        <Chart type="pie" data={pie} x="name" y={["count"]} unit="项" />
      </Section>

      <Section title="任务状态">
        {tasks.map((t) => (
          <Select
            key={t}
            label={t}
            value={current(t)}
            options={options}
            onChange={(v) => setStatus({ ...status, [t]: v })}
          />
        ))}
      </Section>

      <Button label="全部重置为未开始" onClick={() => setStatus({})} />
    </Stack>
  );
}
