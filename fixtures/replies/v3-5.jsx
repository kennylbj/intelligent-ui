export default function App() {
  const items = ['退还电脑', '移交文件', '注销账号', '结清借款', '办理签字'];
  const [done, setDone] = useState([false, false, false, false, false]);
  const toggle = (i) => setDone(done.map((v, idx) => (idx === i ? !v : v)));
  const count = done.filter(Boolean).length;
  const finished = items.filter((_, i) => done[i]);
  return (
    <Stack>
      <Section title="离职交接清单">
        <Stat
          label="已完成"
          value={`${count} / ${items.length}`}
          unit="项"
          tone={count === items.length ? 'success' : 'warning'}
        />
        {items.map((t, i) => (
          <Checkbox key={t} label={t} value={done[i]} onChange={() => toggle(i)} />
        ))}
      </Section>
      {count === items.length ? (
        <Note text="全部交接事项已完成，可安排最后签字确认。" tone="success" />
      ) : (
        <Note text={`还有 ${items.length - count} 项未完成，请继续办理。`} tone="info" />
      )}
      <Button
        label="生成交接确认"
        primary
        onClick={() =>
          ask(`请根据我的离职交接清单写一份交接确认说明：已完成 ${count}/${items.length} 项（${finished.join('、') || '无'}），未完成 ${items.length - count} 项。`)
        }
      />
    </Stack>
  );
}
