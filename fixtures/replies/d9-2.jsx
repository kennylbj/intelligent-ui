export default function App() {
  const items = [
    { name: '系统升级', status: '进行中' },
    { name: '制度修订', status: '已完成' },
    { name: '网点检查', status: '已超期' },
    { name: '数据治理', status: '进行中' },
    { name: '培训计划', status: '未开始' },
  ];
  const order = ['未开始', '进行中', '已超期', '已完成'];
  const color = { '未开始': 'default', '进行中': 'blue', '已超期': 'red', '已完成': 'green' };
  const count = (s) => items.filter((i) => i.status === s).length;
  const rows = order.map((s) => ({ 状态: s, 数量: count(s) }));

  return (
    <Stack>
      <Section title="总体情况">
        <Stack row>
          <Stat label="督办事项总数" value={items.length} unit="项" />
          <Stat label="已完成" value={count('已完成')} unit="项" tone="success" />
          <Stat label="进行中" value={count('进行中')} unit="项" />
          <Stat label="已超期" value={count('已超期')} unit="项" tone="danger" />
          <Stat label="未开始" value={count('未开始')} unit="项" />
        </Stack>
      </Section>

      <Section title="各状态数量">
        <Table rows={rows} columns={[{ key: '状态', title: '状态' }, { key: '数量', title: '数量' }]} />
        <Chart type="bar" data={rows} x="状态" y={['数量']} unit="项" />
      </Section>

      <Section title="督办事项看板">
        <Stack row>
          {order.map((s) => (
            <Section key={s} title={`${s}（${count(s)}）`}>
              <Stack>
                {items
                  .filter((i) => i.status === s)
                  .map((i) => (
                    <Stack key={i.name} row>
                      <Text content={i.name} />
                      <Tag text={i.status} color={color[s]} />
                    </Stack>
                  ))}
              </Stack>
            </Section>
          ))}
        </Stack>
      </Section>
    </Stack>
  );
}
