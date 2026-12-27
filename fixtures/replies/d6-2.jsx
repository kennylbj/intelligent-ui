export default function App() {
  const costA = 300, costB = 120, monthA = 12, monthB = 3;
  const data = [
    { name: 'A 自建', cost: costA, months: monthA },
    { name: 'B 云服务', cost: costB, months: monthB },
  ];
  const rows = [
    { plan: '方案 A 自建机房', cost: `${costA} 万元`, months: `${monthA} 个月`, control: '高' },
    { plan: '方案 B 云服务', cost: `${costB} 万元`, months: `${monthB} 个月`, control: '中' },
  ];
  return (
    <Stack>
      <Stack row>
        <Section title="方案 A 自建机房">
          <Stat label="一次性投入" value={costA} unit="万元" />
          <Stat label="上线周期" value={monthA} unit="个月" />
          <Tag text="可控性 高" color="green" />
        </Section>
        <Section title="方案 B 云服务">
          <Stat label="一次性投入" value={costB} unit="万元" tone="success" />
          <Stat label="上线周期" value={monthB} unit="个月" tone="success" />
          <Tag text="可控性 中" color="orange" />
        </Section>
      </Stack>
      <Table
        columns={[
          { key: 'plan', title: '方案' },
          { key: 'cost', title: '投入' },
          { key: 'months', title: '周期' },
          { key: 'control', title: '可控性' },
        ]}
        rows={rows}
      />
      <Section title="投入对照">
        <Chart type="bar" data={data} x="name" y={['cost']} unit="万元" />
      </Section>
      <Section title="周期对照">
        <Chart type="bar" data={data} x="name" y={['months']} unit="个月" />
      </Section>
      <Note
        tone="info"
        text={`B 比 A 少投 ${costA - costB} 万元、早 ${monthA - monthB} 个月上线；A 换来的额外价值是可控性从「中」提升到「高」。`}
      />
    </Stack>
  );
}
