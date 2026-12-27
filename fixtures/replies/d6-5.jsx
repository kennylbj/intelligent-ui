export default function App() {
  const rows = [
    { name: '方案 A 自建机房', 投入: 300, 周期: 12 },
    { name: '方案 B 云服务', 投入: 120, 周期: 3 },
  ];
  return (
    <Stack>
      <Stack row>
        <Section title="方案 A · 自建机房">
          <Stack row>
            <Stat label="投入" value={300} unit="万元" />
            <Stat label="周期" value={12} unit="个月" />
          </Stack>
          <Stack row>
            <Text content="可控性" muted />
            <Tag text="高" color="green" />
          </Stack>
        </Section>
        <Section title="方案 B · 云服务">
          <Stack row>
            <Stat label="投入" value={120} unit="万元" tone="success" />
            <Stat label="周期" value={3} unit="个月" tone="success" />
          </Stack>
          <Stack row>
            <Text content="可控性" muted />
            <Tag text="中" color="orange" />
          </Stack>
        </Section>
      </Stack>
      <Chart type="bar" data={rows} x="name" y={['投入']} unit="万元" />
      <Chart type="bar" data={rows} x="name" y={['周期']} unit="个月" />
      <Note text={`方案 B 比方案 A 少投 ${300 - 120} 万元、周期短 ${12 - 3} 个月，但可控性低一档。`} tone="info" />
    </Stack>
  );
}
