export default function App() {
  const data = [
    { month: '1月', kwh: 32 },
    { month: '2月', kwh: 28 },
    { month: '3月', kwh: 30 },
    { month: '4月', kwh: 27 },
    { month: '5月', kwh: 29 },
    { month: '6月', kwh: 36 },
    { month: '7月', kwh: 45 },
    { month: '8月', kwh: 47 },
    { month: '9月', kwh: 38 },
    { month: '10月', kwh: 31 },
    { month: '11月', kwh: 30 },
    { month: '12月', kwh: 34 },
  ];
  const total = data.reduce((sum, d) => sum + d.kwh, 0);
  const peak = data.reduce((best, d) => (d.kwh > best.kwh ? d : best), data[0]);

  return (
    <Stack>
      <Section title="全年各月用电量">
        <Chart type="bar" data={data} x="month" y={['kwh']} unit="万度" />
      </Section>
      <Stack row>
        <Stat label="全年合计" value={total} unit="万度" />
        <Stat label="最高月份" value={peak.month} unit={`${peak.kwh} 万度`} tone="warning" />
        <Stat label="月均用电" value={(total / data.length).toFixed(1)} unit="万度" />
      </Stack>
      <Note
        text={`最高月份为 ${peak.month}，用电量 ${peak.kwh} 万度，比月均 ${(total / data.length).toFixed(1)} 万度高出 ${(peak.kwh - total / data.length).toFixed(1)} 万度。`}
        tone="info"
      />
    </Stack>
  );
}
