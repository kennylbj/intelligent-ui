export default function App() {
  const data = [
    { month: '1月', value: 32 }, { month: '2月', value: 28 },
    { month: '3月', value: 30 }, { month: '4月', value: 27 },
    { month: '5月', value: 29 }, { month: '6月', value: 36 },
    { month: '7月', value: 45 }, { month: '8月', value: 47 },
    { month: '9月', value: 38 }, { month: '10月', value: 31 },
    { month: '11月', value: 30 }, { month: '12月', value: 34 },
  ];
  const total = data.reduce((s, d) => s + d.value, 0);
  const peak = data.reduce((m, d) => (d.value > m.value ? d : m), data[0]);
  const low = data.reduce((m, d) => (d.value < m.value ? d : m), data[0]);
  return (
    <Stack>
      <Chart type="bar" data={data} x="month" y={['value']} unit="万度" />
      <Stack row>
        <Stat label="全年合计" value={total} unit="万度" />
        <Stat label="最高月份" value={`${peak.month} ${peak.value}`} unit="万度" tone="warning" />
        <Stat label="最低月份" value={`${low.month} ${low.value}`} unit="万度" />
      </Stack>
      <Note
        text={`用电高峰集中在 ${peak.month}（${peak.value} 万度），7—8 月受降温负荷影响明显；月均值 ${(total / data.length).toFixed(1)} 万度。`}
        tone="info"
      />
    </Stack>
  );
}
