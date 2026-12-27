export default function App() {
  const [done, setDone] = useState([false, false, false, false, false]);
  const items = ['退还电脑', '移交文件', '注销账号', '结清借款', '办理签字'];
  const toggle = (i) => {
    const next = [...done];
    next[i] = !next[i];
    setDone(next);
  };
  const count = done.filter(Boolean).length;
  return (
    <Stack>
      <Section title="离职交接清单">
        {items.map((name, i) => (
          <Checkbox
            key={name}
            label={name}
            value={done[i]}
            onChange={() => toggle(i)}
          />
        ))}
      </Section>
      <Stat label="已完成" value={count} unit={`/ ${items.length} 项`} tone={count === items.length ? 'success' : 'default'} />
      {count === items.length ? <Note text="全部交接项已完成，可办理离职手续。" tone="success" /> : <Note text={`还剩 ${items.length - count} 项待办。`} tone="info" />}
    </Stack>
  );
}
