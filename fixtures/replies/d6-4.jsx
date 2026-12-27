export default function App() {
  const a = { cost: 300, months: 12, control: '高' };
  const b = { cost: 120, months: 3, control: '中' };
  const costDiff = a.cost - b.cost;
  const monthDiff = a.months - b.months;
  const ratio = (a.cost / b.cost).toFixed(1);

  const rows = [
    { item: '一次性投入', a: `${a.cost} 万元`, b: `${b.cost} 万元`, diff: `A 多 ${costDiff} 万元` },
    { item: '建设周期', a: `${a.months} 个月`, b: `${b.months} 个月`, diff: `A 长 ${monthDiff} 个月` },
    { item: '可控性', a: a.control, b: b.control, diff: 'A 更高' },
  ];
  const costData = [
    { name: '方案 A', 投入: a.cost },
    { name: '方案 B', 投入: b.cost },
  ];
  const monthData = [
    { name: '方案 A', 周期: a.months },
    { name: '方案 B', 周期: b.months },
  ];

  return (
    <Stack>
      <Stack row>
        <Section title="方案 A · 自建机房">
          <Stat label="一次性投入" value={a.cost} unit="万元" />
          <Stat label="建设周期" value={a.months} unit="个月" />
          <Tag text="可控性：高" color="green" />
        </Section>
        <Section title="方案 B · 云服务">
          <Stat label="一次性投入" value={b.cost} unit="万元" />
          <Stat label="建设周期" value={b.months} unit="个月" />
          <Tag text="可控性：中" color="orange" />
        </Section>
      </Stack>

      <Chart type="bar" data={costData} x="name" y={['投入']} unit="万元" />
      <Chart type="bar" data={monthData} x="name" y={['周期']} unit="个月" />

      <Table
        columns={[
          { key: 'item', title: '指标' },
          { key: 'a', title: '方案 A 自建' },
          { key: 'b', title: '方案 B 云服务' },
          { key: 'diff', title: '差异' },
        ]}
        rows={rows}
      />

      <Note
        tone="info"
        text={`方案 B 少投入 ${costDiff} 万元、周期短 ${monthDiff} 个月；方案 A 投入约为 B 的 ${ratio} 倍，换来更高的可控性。`}
      />
    </Stack>
  );
}
