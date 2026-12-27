export default function App() {
  const plans = [
    { name: '方案 A', full: '自建机房', invest: 300, months: 12, control: '高', ctrlColor: 'green' },
    { name: '方案 B', full: '云服务', invest: 120, months: 3, control: '中', ctrlColor: 'orange' },
  ];
  const saveInvest = plans[0].invest - plans[1].invest;
  const saveMonths = plans[0].months - plans[1].months;
  const savePct = Math.round(saveInvest / plans[0].invest * 100);

  return (
    <Stack>
      <Stack direction="row">
        <Section title="方案 A · 自建机房">
          <Stat label="投入" value={plans[0].invest} unit="万元" />
          <Stat label="周期" value={plans[0].months} unit="个月" />
          <Stack direction="row">
            <Text content="可控性：" />
            <Tag text={plans[0].control} color={plans[0].ctrlColor} />
          </Stack>
        </Section>
        <Section title="方案 B · 云服务">
          <Stat label="投入" value={plans[1].invest} unit="万元" />
          <Stat label="周期" value={plans[1].months} unit="个月" />
          <Stack direction="row">
            <Text content="可控性：" />
            <Tag text={plans[1].control} color={plans[1].ctrlColor} />
          </Stack>
        </Section>
      </Stack>
      <Note tone="info" text={`B 比 A 少投入 ${saveInvest} 万元（约省 ${savePct}%），周期短 ${saveMonths} 个月`} />
      <Section title="指标对比">
        <Tabs>
          <TabItem label="投入（万元）">
            <Chart type="bar" data={plans.map(p => ({ name: p.name, value: p.invest }))} x="name" y={['value']} unit="万元" />
          </TabItem>
          <TabItem label="周期（月）">
            <Chart type="bar" data={plans.map(p => ({ name: p.name, value: p.months }))} x="name" y={['value']} unit="个月" />
          </TabItem>
          <TabItem label="对照表">
            <Table
              columns={[
                { key: 'item', title: '指标' },
                { key: 'a', title: '方案 A 自建' },
                { key: 'b', title: '方案 B 云服务' },
              ]}
              rows={[
                { item: '投入', a: '300 万元', b: '120 万元' },
                { item: '周期', a: '12 个月', b: '3 个月' },
                { item: '可控性', a: '高', b: '中' },
                { item: '优势', a: '自主可控、长期成本可控', b: '上线快、试错成本低' },
                { item: '风险', a: '资金与周期压力大', b: '依赖厂商、长期费用或增长' },
              ]}
            />
          </TabItem>
        </Tabs>
      </Section>
    </Stack>
  );
}
