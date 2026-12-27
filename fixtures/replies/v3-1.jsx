export default function App() {
  const items = [
    { key: 'computer', label: '退还电脑及办公设备' },
    { key: 'files', label: '移交工作文件与资料' },
    { key: 'account', label: '注销系统账号与权限' },
    { key: 'loan', label: '结清借款与报销款' },
    { key: 'sign', label: '办理离职签字确认' },
  ];
  const [done, setDone] = useState({});
  const count = items.filter(i => done[i.key]).length;
  const rest = items.filter(i => !done[i.key]).map(i => i.label);
  return (
    <Stack>
      <Section title="离职交接清单">
        {items.map(i => (
          <Checkbox
            key={i.key}
            label={i.label}
            value={!!done[i.key]}
            onChange={v => setDone({ ...done, [i.key]: v })}
          />
        ))}
      </Section>
      <Stat
        label="已完成"
        value={`${count} / ${items.length}`}
        unit="项"
        tone={count === items.length ? 'success' : 'warning'}
      />
      {count === items.length ? (
        <Note tone="success" text="全部交接事项已完成，可办理离职手续。" />
      ) : (
        <Note text={`还有 ${items.length - count} 项未完成：${rest.join('、')}`} />
      )}
    </Stack>
  );
}
