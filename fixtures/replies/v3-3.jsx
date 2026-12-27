export default function App() {
  const [items, setItems] = useState([
    { key: 'laptop', label: '退还电脑（含配件、充电器）', done: false },
    { key: 'files', label: '移交工作文件与资料', done: false },
    { key: 'accounts', label: '注销系统与平台账号', done: false },
    { key: 'loan', label: '结清借款与费用报销', done: false },
    { key: 'sign', label: '办理交接签字确认', done: false },
  ]);

  const toggle = (key, value) =>
    setItems(items.map(it => (it.key === key ? { ...it, done: value } : it)));

  const doneCount = items.filter(it => it.done).length;
  const total = items.length;
  const percent = Math.round((doneCount / total) * 100);
  const pending = items.filter(it => !it.done).map(it => it.label);
  const doneLabels = items.filter(it => it.done).map(it => it.label);

  const summary =
    doneCount === total
      ? '全部交接项已完成，可办理最终离职手续。'
      : `还剩 ${total - doneCount} 项未完成：${pending.join('、')}。`;

  return (
    <Stack>
      <Section title="离职交接清单">
        {items.map(it => (
          <Checkbox
            key={it.key}
            label={it.label}
            value={it.done}
            onChange={v => toggle(it.key, v)}
          />
        ))}
      </Section>

      <Stack row>
        <Stat label="已完成" value={doneCount} unit={`/ ${total} 项`} tone={doneCount === total ? 'success' : 'warning'} />
        <Stat label="完成进度" value={percent} unit="%" />
      </Stack>

      <Note text={summary} tone={doneCount === total ? 'success' : 'info'} />

      <Button
        label="生成交接确认单"
        primary
        onClick={() =>
          ask(
            `我已完成 ${doneCount}/${total} 项离职交接。已完成：${doneLabels.join('、') || '暂无'}；未完成：${pending.join('、') || '无'}。请据此生成一份离职交接确认单。`
          )
        }
      />
    </Stack>
  );
}
