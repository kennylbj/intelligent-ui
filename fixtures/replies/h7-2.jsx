export default function App() {
  const tasks = ['写方案', '做预算', '招标', '签合同', '验收'];
  const states = ['未开始', '进行中', '完成'];
  const options = states.map(s => ({ value: s, label: s }));
  const [statuses, setStatuses] = useState(() =>
    Object.fromEntries(tasks.map(t => [t, '未开始']))
  );

  const counts = { 未开始: 0, 进行中: 0, 完成: 0 };
  tasks.forEach(t => { counts[statuses[t]] += 1; });
  const pct = (counts['完成'] / tasks.length) * 100;
  const chartData = states.map(s => ({ status: s, count: counts[s] }));

  const setStatus = (task, value) =>
    setStatuses(prev => ({ ...prev, [task]: value }));

  return (
    <Stack>
      <Section title="进度概览">
        <Stack row>
          <Stat label="未开始" value={counts['未开始']} unit="项" />
          <Stat label="进行中" value={counts['进行中']} unit="项" tone="warning" />
          <Stat label="完成" value={counts['完成']} unit="项" tone="success" />
          <Stat
            label="完成百分比"
            value={Math.round(pct)}
            unit="%"
            tone={counts['完成'] === tasks.length ? 'success' : 'default'}
          />
        </Stack>
        <Chart type="pie" data={chartData} x="status" y={['count']} unit="项" />
      </Section>
      <Section title="任务列表">
        {tasks.map(t => (
          <Select
            key={t}
            label={t}
            value={statuses[t]}
            options={options}
            onChange={v => setStatus(t, v)}
          />
        ))}
      </Section>
    </Stack>
  );
}
