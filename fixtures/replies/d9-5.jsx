export default function App() {
  const [items, setItems] = useState([
    { name: '系统升级', status: '进行中' },
    { name: '制度修订', status: '已完成' },
    { name: '网点检查', status: '已超期' },
    { name: '数据治理', status: '进行中' },
    { name: '培训计划', status: '未开始' },
  ]);
  const columns = [
    { status: '未开始', color: 'default' },
    { status: '进行中', color: 'blue' },
    { status: '已完成', color: 'green' },
    { status: '已超期', color: 'red' },
  ];
  const count = (s) => items.filter((i) => i.status === s).length;
  const move = (name, status) =>
    setItems(items.map((i) => (i.name === name ? { ...i, status } : i)));

  return (
    <Stack>
      <Stack row>
        <Stat label="事项总数" value={items.length} unit="项" />
        {columns.map((c) => (
          <Stat
            key={c.status}
            label={c.status}
            value={count(c.status)}
            unit="项"
            tone={c.status === '已超期' && count(c.status) > 0 ? 'danger' : undefined}
          />
        ))}
      </Stack>

      <Stack row>
        {columns.map((c) => (
          <Section key={c.status} title={`${c.status}（${count(c.status)} 项）`}>
            {items
              .filter((i) => i.status === c.status)
              .map((i) => (
                <Tag key={i.name} text={i.name} color={c.color} />
              ))}
            {count(c.status) === 0 && <Text content="暂无事项" muted />}
          </Section>
        ))}
      </Stack>

      <Section title="调整状态">
        {items.map((i) => (
          <Select
            key={i.name}
            label={i.name}
            value={i.status}
            options={columns.map((c) => ({ value: c.status, label: c.status }))}
            onChange={(v) => move(i.name, v)}
          />
        ))}
      </Section>
    </Stack>
  );
}
