export default function App() {
  const [rows, setRows] = useState([
    { id: 1, item: "交通费", amount: 120 },
    { id: 2, item: "住宿费", amount: 480 },
  ]);
  const [nextId, setNextId] = useState(3);

  const updateRow = (id, field, value) => {
    setRows(rs => rs.map(r => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const addRow = () => {
    setRows(rs => [...rs, { id: nextId, item: "", amount: 0 }]);
    setNextId(id => id + 1);
  };

  const removeRow = id => {
    setRows(rs => rs.filter(r => r.id !== id));
  };

  const total =
    Math.round(
      rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0) * 100
    ) / 100;

  return (
    <Stack>
      <Section title="报销明细">
        {rows.map(row => (
          <Stack row key={row.id}>
            <TextInput
              label="事项"
              value={row.item}
              placeholder="如：交通费"
              onChange={v => updateRow(row.id, "item", v)}
            />
            <NumberInput
              label="金额"
              value={row.amount}
              min={0}
              step={0.01}
              unit="元"
              onChange={v => updateRow(row.id, "amount", v)}
            />
            <Button label="删除" onClick={() => removeRow(row.id)} />
          </Stack>
        ))}
        <Button label="添加一行" primary onClick={addRow} />
      </Section>

      <Section title="合计">
        <Stat label="报销总额" value={total} unit="元" />
      </Section>
    </Stack>
  );
}
