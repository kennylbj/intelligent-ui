export default function App() {
  const items = [
    { title: '需求申报', description: '已完成' },
    { title: '预算审核', description: '已完成' },
    { title: '招标', description: '进行中' },
    { title: '评标', description: '待开始' },
    { title: '合同签订', description: '待开始' },
    { title: '验收', description: '待开始' }
  ];
  const done = 2;
  const total = items.length;
  return (
    <Stack>
      <Section title="采购流程进度">
        <Stat label="当前环节" value="招标" />
        <Stat label="已完成环节" value={done} unit={`/ ${total}`} />
      </Section>
      <Steps items={items} current={done} />
      <Note text="招标阶段建议重点跟踪：招标文件发出、投标截止时间、开标记录，确保进入评标环节时材料齐全。" tone="info" />
    </Stack>
  );
}
