export default function App() {
  const [filter, setFilter] = useState('全部');

  const items = [
    { name: '系统升级', status: '进行中' },
    { name: '制度修订', status: '已完成' },
    { name: '门店检查', status: '已超期' },
    { name: '数据治理', status: '进行中' },
    { name: '培训计划', status: '未开始' },
  ];

  const order = ['未开始', '进行中', '已超期', '已完成'];
  const toneOf = { 未开始: 'default', 进行中: 'blue', 已超期: 'red', 已完成: 'green' };
  const statTone = { 已完成: 'success', 已超期: 'danger' };

  const count = (s) => items.filter((i) => i.status === s).length;
  const shown = filter === '全部' ? items : items.filter((i) => i.status === filter);
  const options = [{ value: '全部', label: '全部' }].concat(
    order.map((s) => ({ value: s, label: `${s}（${count(s)}）` }))
  );

  return (
    <Stack>
      <Section title="各状态数量">
        <Stack row>
          <Stat label="督办事项总数" value={items.length} unit="项" />
          {order.map((s) => (
            <Stat key={s} label={s} value={count(s)} unit="项" tone={statTone[s]} />
          ))}
        </Stack>
      </Section>

      <Select label="按状态筛选" value={filter} onChange={setFilter} options={options} />

      <Stack row>
        {order.map((s) => {
          const cards = shown.filter((i) => i.status === s);
          return (
            <Section key={s} title={`${s}（${count(s)}）`}>
              <Stack>
                {cards.map((i) => (
                  <Tag key={i.name} text={i.name} color={toneOf[s]} />
                ))}
                {cards.length === 0 && <Text content="暂无事项" muted />}
              </Stack>
            </Section>
          );
        })}
      </Stack>

      {count('已超期') > 0 && (
        <Note
          text={`有 ${count('已超期')} 项已超期，建议优先协调处理。`}
          tone="warning"
        />
      )}
    </Stack>
  );
}
