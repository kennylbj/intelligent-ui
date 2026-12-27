export default function App() {
  const names = ['写方案', '做预算', '招标', '签合同', '验收'];
  const statuses = ['未开始', '进行中', '完成'];
  const [st, setSt] = useState(names.map(() => '未开始'));
  const count = s => st.filter(x => x === s).length;
  const done = count('完成');
  const set = (i, v) => setSt(st.map((x, j) => (j === i ? v : x)));
  const color = s => (s === '完成' ? 'green' : s === '进行中' ? 'orange' : 'default');
  const opts = statuses.map(s => ({ value: s, label: s }));
  return (
    <Stack>
      <Stack row>
        <Stat label="未开始" value={count('未开始')} unit="项" />
        <Stat label="进行中" value={count('进行中')} unit="项" />
        <Stat label="完成" value={done} unit="项" tone="success" />
        <Stat label="完成百分比" value={done / names.length * 100} unit="%" tone="success" />
      </Stack>
      <Section title="任务看板">
        <Stack>
          {names.map((n, i) => (
            <Stack row key={n}>
              <Select label={n} value={st[i]} options={opts} onChange={v => set(i, v)} />
              <Tag text={st[i]} color={color(st[i])} />
            </Stack>
          ))}
        </Stack>
      </Section>
    </Stack>
  );
}
