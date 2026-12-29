export default function App() {
  const tasks = ['写方案', '做预算', '招标', '签合同', '验收'];
  const labels = ['未开始', '进行中', '完成'];
  const [states, setStates] = useState([0, 0, 0, 0, 0]);

  const counts = [0, 0, 0];
  states.forEach((s) => { counts[s] += 1; });
  const done = Math.round((counts[2] / tasks.length) * 100);

  const set = (i, s) => setStates(states.map((v, j) => (j === i ? s : v)));

  return (
    <Stack>
      <Stack row>
        <Stat label="未开始" value={counts[0]} unit="项" />
        <Stat label="进行中" value={counts[1]} unit="项" />
        <Stat label="完成" value={counts[2]} unit="项" />
        <Stat label="完成率" value={done} unit="%" tone={done === 100 ? 'success' : undefined} />
      </Stack>
      <Progress label="整体完成度" value={done} unit="%" />
      <Section title="任务列表">
        {tasks.map((name, i) => (
          <Stack row key={name}>
            <Text content={name} />
            {labels.map((l, s) => (
              <Button
                key={l}
                label={l}
                primary={states[i] === s}
                onClick={() => set(i, s)}
              />
            ))}
          </Stack>
        ))}
      </Section>
      <Button label="全部重置为未开始" onClick={() => setStates([0, 0, 0, 0, 0])} />
    </Stack>
  );
}
