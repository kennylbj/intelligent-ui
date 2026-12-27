export default function App() {
  const data = [
    { month: '1月', usage: 32 },
    { month: '2月', usage: 28 },
    { month: '3月', usage: 30 },
    { month: '4月', usage: 27 },
    { month: '5月', usage: 29 },
    { month: '6月', usage: 36 },
    { month: '7月', usage: 45 },
    { month: '8月', usage: 47 },
    { month: '9月', usage: 38 },
    { month: '10月', usage: 31 },
    { month: '11月', usage: 30 },
    { month: '12月', usage: 34 }
  ];

  const total = data.reduce((sum, d) => sum + d.usage, 0);
  const peak = data.reduce((max, d) => (d.usage > max.usage ? d : max), data[0]);
  const avg = total / data.length;

  return (
    <Stack>
      <Chart type="bar" data={data} x="month" y={['usage']} unit="万度" />
      <Section title="关键数据">
        <Stack row>
          <Stat label="全年合计" value={total} unit="万度" />
          <Stat label="最高月份" value={`${peak.month}（${peak.usage} 万度）`} tone="warning" />
          <Stat label="月均用电" value={avg.toFixed(1)} unit="万度" />
        </Stack>
      </Section>
    </Stack>
  );
}
