export default function App() {
  const [rows, setRows] = useState([
    { id: 1, item: '交通费', amount: 120 },
    { id: 2, item: '住宿费', amount: 480 },
  ]);
  const [nextId, setNextId] = useState(3);

  const updateRow = (id, patch) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const addRow = () => {
    setRows((prev) => [...prev, { id: nextId, item: '', amount: 0 }]);
    setNextId((n) => n + 1);
  };

  const removeRow = (id) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const total = Math.round(rows.reduce((s, r) => s + (Number(r.amount) || 0), 0) * 100) / 100;
  const incomplete = rows.filter((r) => !r.item.trim() || !(Number(r.amount) > 0)).length;

  return (
    <Stack>
      <Section title="报销明细">
        {rows.map((r) => (
          <Stack key={r.id} direction="row">
            <TextInput
              label="事项"
              value={r.item}
              placeholder="如：交通费"
              onChange={(v) => updateRow(r.id, { item: v })}
            />
            <NumberInput
              label="金额"
              value={Number.isFinite(r.amount) ? r.amount : 0}
              min={0}
              step={1}
              unit="元"
              onChange={(v) => updateRow(r.id, { amount: Number.isFinite(v) ? v : 0 })}
            />
            <Button label="删除" onClick={() => removeRow(r.id)} />
          </Stack>
        ))}
        {rows.length === 0 && <Note text="暂无明细，点下方「添加一行」开始填写。" tone="info" />}
        {incomplete > 0 && (
          <Note text={`有 ${incomplete} 行尚未填完整（事项为空或金额为 0）`} tone="warning" />
        )}
        <Button label="添加一行" onClick={addRow} primary />
      </Section>

      <Section title="合计">
        <Stack direction="row">
          <Stat label="合计金额" value={total} unit="元" />
          <Stat label="明细笔数" value={rows.length} unit="笔" />
        </Stack>
      </Section>
    </Stack>
  );
}
