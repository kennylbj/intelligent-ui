export default function App() {
  const STATUS = ['未开始', '进行中', '完成'];
  const TASKS = ['写方案', '做预算', '招标', '签合同', '验收'];
  const [states, setStates] = useState(TASKS.map(() => 0));

  const cycle = (i) => {
    setStates(prev => prev.map((s, idx) => (idx === i ? (s + 1) % 3 : s)));
  };

  const todo = states.filter(s => s === 0).length;
  const doing = states.filter(s => s === 1).length;
  const done = states.filter(s => s === 2).length;
  const pct = Math.round((done / TASKS.length) * 100);
  const tagColor = ['default', 'orange', 'green'];

  return (
    <Stack>
      <Section title="进度总览">
        <Stack row>
          <Stat label="未开始" value={todo} unit="项" />
          <Stat label="进行中" value={doing} unit="项" tone="warning" />
          <Stat label="完成" value={done} unit="项" tone="success" />
          <Stat label="完成百分比" value={pct} unit="%" tone={pct === 100 ? 'success' : undefined} />
        </Stack>
      </Section>
      <Section title="任务列表">
        {TASKS.map((name, i) => (
          <Stack key={name} row>
            <Text content={name} />
            <Tag text={STATUS[states[i]]} color={tagColor[states[i]]} />
            <Button label="切换" onClick={() => cycle(i)} />
          </Stack>
        ))}
      </Section>
    </Stack>
  );
}
