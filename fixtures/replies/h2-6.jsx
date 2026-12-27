export default function App() {
  const [rows, setRows] = useState([
    { id: 1, item: '交通费', amount: 120 },
    { id: 2, item: '住宿费', amount: 480 },
  ]);
  const nextId = useRef(3);

  const update = (id, key, value) =>
    setRows(rows.map(r => (r.id === id ? { ...r, [key]: value } : r)));
  const remove = (id) => setRows(rows.filter(r => r.id !== id));
  const add = () =>
    setRows([...rows, { id: nextId.current++, item: '', amount: 0 }]);
  const total = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  return (
    <Stack>
      <Section title="报销明细">
        {rows.map((r, i) => (
          <Stack row key={r.id}>
            <TextInput
              label={`事项 ${i + 1}`}
              value={r.item}
              placeholder="如：交通费"
              onChange={v => update(r.id, 'item', v)}
            />
            <NumberInput
              label="金额"
              value={r.amount}
              min={0}
              step={10}
              unit="元"
              onChange={v => update(r.id, 'amount', v)}
            />
            <Button label="删除" onClick={() => remove(r.id)} />
          </Stack>
        ))}
        <Button label="添加一行" primary onClick={add} />
      </Section>
      <Stat label="合计" value={total} unit="元" />
      <Text content={`共 ${rows.length} 行明细`} muted />
    </Stack>
  );
}
