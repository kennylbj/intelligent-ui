export default function App() {
  const tasks = ['写方案', '做预算', '招标', '签合同', '验收'];
  const options = [
    { value: '未开始', label: '未开始' },
    { value: '进行中', label: '进行中' },
    { value: '完成', label: '完成' },
  ];
  const [status, setStatus] = useState({});

  const get = (t) => status[t] || '未开始';
  const update = (t, v) => setStatus({ ...status, [t]: v });
  const count = (s) => tasks.filter((t) => get(t) === s).length;

  const done = count('完成');
  const pct = Math.round((done / tasks.length) * 100);

  return (
    <Stack>
      <Section title="整体进度">
        <Stack row>
          <Stat label="未开始" value={count('未开始')} unit="项" />
          <Stat label="进行中" value={count('进行中')} unit="项" tone="warning" />
          <Stat label="完成" value={done} unit="项" tone="success" />
          <Stat label="完成率" value={pct} unit="%" tone={pct === 100 ? 'success' : undefined} />
        </Stack>
      </Section>
      <Section title="任务看板">
        {tasks.map((t) => (
          <Select key={t} label={t} value={get(t)} options={options} onChange={(v) => update(t, v)} />
        ))}
      </Section>
    </Stack>
  );
}
