export default function App() {
  const steps = [
    { title: '需求申报', description: '已完成' },
    { title: '预算审核', description: '已完成' },
    { title: '招标', description: '进行中' },
    { title: '评标', description: '待开始' },
    { title: '合同签订', description: '待开始' },
    { title: '验收', description: '待开始' },
  ];
  return (
    <Stack>
      <Section title="采购流程进度">
        <Steps items={steps} current={2} />
      </Section>
    </Stack>
  );
}
