export default function App() {
  const steps = [
    { title: '需求申报', description: '已完成 · 需求部门提交采购申请' },
    { title: '预算审核', description: '已完成 · 财务确认预算与资金来源' },
    { title: '招标', description: '进行中 · 发布招标文件、接收投标' },
    { title: '评标', description: '待开始 · 组建评标委员会评审' },
    { title: '合同签订', description: '待开始 · 确定中标人并签署合同' },
    { title: '验收', description: '待开始 · 到货或完工后组织验收' },
  ];

  const status = [
    { stage: '需求申报', state: '已完成', tag: 'green' },
    { stage: '预算审核', state: '已完成', tag: 'green' },
    { stage: '招标', state: '进行中', tag: 'orange' },
    { stage: '评标', state: '待开始', tag: 'default' },
    { stage: '合同签订', state: '待开始', tag: 'default' },
    { stage: '验收', state: '待开始', tag: 'default' },
  ];

  return (
    <Stack>
      <Section title="采购流程进度">
        <Steps items={steps} current={2} />
      </Section>
      <Section title="环节概览">
        <Stack row>
          <Stat label="已完成" value={2} unit="环" tone="success" />
          <Stat label="进行中" value={1} unit="环" tone="warning" />
          <Stat label="待开始" value={3} unit="环" />
          <Stat label="整体进度" value="50%" />
        </Stack>
        <Table
          columns={[
            { key: 'stage', title: '环节' },
            { key: 'state', title: '状态' },
          ]}
          rows={status}
        />
      </Section>
      <Note text="招标环节的关键节点：发布招标公告 → 发售招标文件 → 答疑澄清 → 投标截止并开标。开标后即可进入评标。" tone="info" />
    </Stack>
  );
}
