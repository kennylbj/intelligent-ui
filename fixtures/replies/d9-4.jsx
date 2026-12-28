export default function App() {
  const statuses = [
    { name: '未开始', color: 'default', items: ['培训计划'] },
    { name: '进行中', color: 'blue', items: ['系统升级', '数据治理'] },
    { name: '已完成', color: 'green', items: ['制度修订'] },
    { name: '已超期', color: 'red', items: ['门店检查'] },
  ];
  const total = statuses.reduce((s, g) => s + g.items.length, 0);

  return (
    <Stack>
      <Section title="督办事项总览">
        <Stack direction="row">
          {statuses.map((g) => (
            <Stat key={g.name} label={g.name} value={g.items.length} unit="项" tone={g.color === 'red' ? 'danger' : undefined} />
          ))}
          <Stat label="合计" value={total} unit="项" />
        </Stack>
      </Section>

      <Stack direction="row">
        {statuses.map((g) => (
          <Section key={g.name} title={`${g.name}（${g.items.length}）`}>
            <Stack>
              {g.items.map((item) => (
                <Stack key={item} direction="row">
                  <Text content={item} />
                  <Tag text={g.name} color={g.color} />
                </Stack>
              ))}
            </Stack>
          </Section>
        ))}
      </Stack>
    </Stack>
  );
}
