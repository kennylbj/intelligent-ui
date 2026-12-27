export default function App() {
  const items = [
    { name: '系统升级', status: '进行中' },
    { name: '制度修订', status: '已完成' },
    { name: '网点检查', status: '已超期' },
    { name: '数据治理', status: '进行中' },
    { name: '培训计划', status: '未开始' },
  ];
  const order = ['未开始', '进行中', '已超期', '已完成'];
  const color = { '未开始': 'blue', '进行中': 'orange', '已超期': 'red', '已完成': 'green' };
  const [filter, setFilter] = useState('全部');

  const count = (s) => items.filter((i) => i.status === s).length;
  const stats = order.map((s) => ({ status: s, count: count(s) }));
  const visible = order.filter((s) => filter === '全部' || filter === s);

  return (
    <Stack>
      <Section title="督办事项总览">
        <Stack row>
          <Stat label="事项总数" value={items.length} unit="项" />
          {stats.map((s) => (
            <Stat
              key={s.status}
              label={s.status}
              value={s.count}
              unit="项"
              tone={s.status === '已超期' ? 'danger' : s.count > 0 ? 'success' : undefined}
            />
          ))}
        </Stack>
      </Section>

      <Section title="各状态数量">
        <Chart type="bar" data={stats} x="status" y={['count']} unit="项" />
      </Section>

      <Section title="状态看板">
        <Select
          label="筛选状态"
          value={filter}
          onChange={setFilter}
          options={[{ value: '全部', label: '全部' }, ...order.map((s) => ({ value: s, label: s }))]}
        />
        <Table
          columns={[{ key: 'status', title: '状态' }, { key: 'count', title: '数量' }]}
          rows={stats}
        />
        {visible.map((s) => (
          <Stack key={s} row>
            <Tag text={s} color={color[s]} />
            {items.filter((i) => i.status === s).map((i) => (
              <Text key={i.name} content={i.name} />
            ))}
            {count(s) === 0 && <Text content="暂无事项" muted />}
          </Stack>
        ))}
      </Section>

      <Note
        tone="warning"
        text="「网点检查」已超期，建议立即催办并明确新的完成时限；「培训计划」尚未启动，需尽快排期。"
      />
    </Stack>
  );
}
