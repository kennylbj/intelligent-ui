export default function App() {
  const [rows, setRows] = useState([
    { id: 1, item: '交通费', amount:120 },
    { id: 2, item: '住宿费', amount:480 },
  ]);
  const [nextId, setNextId] = useState(3);

  const total = rows.reduce((sum, r) => sum + (r.amount || 0), 0);
  const emptyCount = rows.filter(r => !r.item.trim()).length;

  const updateRow = (id, key, value) => {
    setRows(rows.map(r => (r.id === id ? { ...r, [key]: value } : r)));
  };
  const removeRow = (id) => {
    setRows(rows.filter(r => r.id !== id));
  };
  const addRow = () => {
    setRows([...rows, { id: nextId, item: '', amount: 0 }]);
    setNextId(nextId + 1);
  };

  return (
    <Stack>
      <Section title="报销明细">
        {rows.length === 0 ? (
          <Text content="暂无明细，点击下方按钮添加一行。" muted />
        ) : (
          rows.map((r, i) => (
            <Stack key={r.id} row>
              <TextInput
                label={`第 ${i + 1} 行 · 事项`}
                value={r.item}
                placeholder="如：交通费"
                onChange={(v) => updateRow(r.id, 'item', v)}
              />
              <NumberInput
                label="金额"
                value={r.amount}
                min={0}
                step={1}
                unit="元"
                onChange={(v) => updateRow(r.id, 'amount', v)}
              />
              <Button label="删除" onClick={() => removeRow(r.id)} />
            </Stack>
          ))
        )}
        <Button label="+ 添加一行" primary onClick={addRow} />
      </Section>

      <Section title="合计">
        <Stat label="条目数" value={rows.length} unit="行" />
        <Stat label="报销总额" value={total} unit="元" tone="success" />
      </Section>

      {emptyCount > 0 && (
        <Note text={`有 ${emptyCount} 行还没有填写事项。`} tone="warning" />
      )}
    </Stack>
  );
}
