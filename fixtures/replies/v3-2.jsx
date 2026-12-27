export default function App() {
  const items = [
    { key: 'pc', label: '退还电脑及配件' },
    { key: 'files', label: '移交文件与资料' },
    { key: 'account', label: '注销账号与权限' },
    { key: 'loan', label: '结清借款与报销' },
    { key: 'sign', label: '办理签字与证明' },
  ];
  const [done, setDone] = useState({
    pc: false, files: false, account: false, loan: false, sign: false,
  });

  const completed = items.filter((i) => done[i.key]).length;
  const total = items.length;
  const remaining = items.filter((i) => !done[i.key]);
  const pct = Math.round((completed / total) * 100);

  const chartData = [
    { name: '已完成', count: completed },
    { name: '未完成', count: total - completed },
  ];

  const summary = () => {
    const finished = items.filter((i) => done[i.key]).map((i) => i.label).join('、');
    const todo = remaining.map((i) => i.label).join('、');
    return `离职交接进度：已完成 ${completed}/${total} 项。` +
      (finished ? `已完成：${finished}。` : '') +
      (todo ? `待办理：${todo}。` : '全部交接事项已办理完毕。');
  };

  return (
    <Stack>
      <Section title="离职交接清单">
        {items.map((i) => (
          <Checkbox
            key={i.key}
            label={i.label}
            value={done[i.key]}
            onChange={(v) => setDone({ ...done, [i.key]: v })}
          />
        ))}
      </Section>

      <Section title="进度">
        <Stack row>
          <Stat label="已完成" value={completed} unit={`/ ${total} 项`} tone={completed === total ? 'success' : undefined} />
          <Stat label="完成度" value={pct} unit="%" tone={completed === total ? 'success' : 'warning'} />
        </Stack>
        <Chart type="pie" data={chartData} x="name" y={['count']} unit="项" />
        {completed === total ? (
          <Note text="全部交接事项已完成，可提交交接单并办理离职手续。" tone="success" />
        ) : (
          <Note text={`还剩 ${remaining.length} 项未办理，请与接手人、HR 逐项确认。`} tone="warning" />
        )}
      </Section>

      <Button label="生成交接确认话术" primary onClick={() => ask(summary())} />
    </Stack>
  );
}
