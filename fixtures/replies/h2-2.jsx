export default function App() {
  const [rows, setRows] = useState([
    { id: 1, item: '交通费', amount: 120 },
    { id: 2, item: '住宿费', amount: 480 },
  ]);
  const [nextId, setNextId] = useState(3);

  const updateRow = (id, patch) =>
    setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const removeRow = (id) => setRows(rows.filter((r) => r.id !== id));
  const addRow = () => {
    setRows([...rows, { id: nextId, item: '', amount: 0 }]);
    setNextId(nextId + 1);
  };

  const total =
    Math.round(rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0) * 100) / 100;

  const draft = () => {
    const items = rows
      .filter((r) => r.item.trim())
      .map((r) => `${r.item.trim()} ${r.amount}元`)
      .join('、');
    ask(
      items
        ? `请按以下报销明细起草报销单：${items}，合计 ${total.toFixed(2)} 元。`
        : '请帮我起草一份报销单模板。'
    );
  };

  return (
    <Stack>
      <Section title="报销明细">
        {rows.length === 0 ? <Text content="暂无明细，点击下方按钮添加一行。" muted /> : null}
        {rows.map((r) => (
          <Stack key={r.id} row>
            <TextInput
              label="事项"
              value={r.item}
              placeholder="如：交通费"
              onChange={(v) => updateRow(r.id, { item: v })}
            />
            <NumberInput
              label="金额"
              value={r.amount}
              min={0}
              step={0.01}
              unit="元"
              onChange={(v) => updateRow(r.id, { amount: v })}
            />
            <Button label="删除" onClick={() => removeRow(r.id)} />
          </Stack>
        ))}
        <Button label="＋ 添加一行" onClick={addRow} primary />
      </Section>

      <Stack row>
        <Stat label="明细行数" value={rows.length} unit="行" />
        <Stat label="合计金额" value={total.toFixed(2)} unit="元" />
      </Stack>

      <Note text="金额随输入自动合计，新增或删除行后合计同步更新。" tone="info" />
      <Button label="起草报销单" onClick={draft} />
    </Stack>
  );
}
