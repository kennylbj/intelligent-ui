export default function App() {
  const TASKS = ['写方案', '做预算', '招标', '签合同', '验收'];
  const [status, setStatus] = useState({
    '写方案': '未开始',
    '做预算': '未开始',
    '招标': '未开始',
    '签合同': '未开始',
    '验收': '未开始',
  });
  const options = [
    { value: '未开始', label: '未开始' },
    { value: '进行中', label: '进行中' },
    { value: '完成', label: '完成' },
  ];
  const count = (s) => TASKS.filter((t) => status[t] === s).length;
  const done = count('完成');
  const pct = Math.round((done / TASKS.length) * 100);
  const chartRows = [
    { 状态: '未开始', 数量: count('未开始') },
    { 状态: '进行中', 数量: count('进行中') },
    { 状态: '完成', 数量: count('完成') },
  ];

  return (
    <Stack>
      <Section title="总体进度">
        <Stack row>
          <Stat label="未开始" value={count('未开始')} unit="项" />
          <Stat label="进行中" value={count('进行中')} unit="项" tone="warning" />
          <Stat label="完成" value={count('完成')} unit="项" tone="success" />
          <Stat label="完成百分比" value={pct} unit="%" />
        </Stack>
        <Note
          text={`共 ${TASKS.length} 项，已完成 ${done} 项（${pct}%）`}
          tone={pct === 100 ? 'success' : 'info'}
        />
      </Section>

      <Section title="任务状态">
        {TASKS.map((t) => (
          <Select
            key={t}
            label={t}
            value={status[t]}
            options={options}
            onChange={(v) => setStatus((prev) => ({ ...prev, [t]: v }))}
          />
        ))}
      </Section>

      <Chart type="bar" data={chartRows} x="状态" y={['数量']} unit="项" />
    </Stack>
  );
}
