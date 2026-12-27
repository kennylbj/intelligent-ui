export default function App() {
  const [rows, setRows] = useState([
    { id: 1, name: '交通费', amount: 120 },
    { id: 2, name: '住宿费', amount: 480 },
  ]);
  const [nextId, setNextId] = useState(3);

  const update = (id, key, value) => {
    setRows(rows.map(r => (r.id === id ? { ...r, [key]: value } : r)));
  };
  const remove = (id) => setRows(rows.filter(r => r.id !== id));
  const add = () => {
    setRows([...rows, { id: nextId, name: '', amount: 0 }]);
    setNextId(nextId + 1);
  };

  const total = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  return (
    <Stack>
      <Section title="报销明细">
        <Stack>
          {rows.map(r => (
            <Stack row key={r.id}>
              <TextInput
                label="事项"
                value={r.name}
                placeholder="如：交通费"
                onChange={v => update(r.id, 'name', v)}
              />
              <NumberInput
                label="金额"
                value={r.amount}
                min={0}
                step={1}
                unit="元"
                onChange={v => update(r.id, 'amount', v)}
              />
              <Button label="删除" onClick={() => remove(r.id)} />
            </Stack>
          ))}
          <Stack row>
            <Button label="+ 添加一行" onClick={add} primary />
          </Stack>
        </Stack>
      </Section>

      <Section title="汇总">
        <Stat label="合计" value={total} unit="元" />
        <Text content={`共 ${rows.length} 项`} muted />
      </Section>
    </Stack>
  );
}
