export default function App() {
  const items = [
    { title: '需求申报', description: '已完成' },
    { title: '预算审核', description: '已完成' },
    { title: '招标', description: '进行中：发布招标文件、接收投标' },
    { title: '评标', description: '待启动' },
    { title: '合同签订', description: '待启动' },
    { title: '验收', description: '待启动' },
  ];
  const current = 2;
  return (
    <Stack>
      <Section title="采购流程进度">
        <Steps items={items} current={current} />
      </Section>
      <Note text={`共 ${items.length} 步，已完成 ${current} 步，当前处于「${items[current].title}」环节。`} tone="info" />
    </Stack>
  );
}
