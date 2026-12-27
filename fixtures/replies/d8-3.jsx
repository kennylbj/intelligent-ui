export default function App() {
  const data = [
    { 月份: '1月', 用电量: 32 }, { 月份: '2月', 用电量: 28 }, { 月份: '3月', 用电量: 30 },
    { 月份: '4月', 用电量: 27 }, { 月份: '5月', 用电量: 29 }, { 月份: '6月', 用电量: 36 },
    { 月份: '7月', 用电量: 45 }, { 月份: '8月', 用电量: 47 }, { 月份: '9月', 用电量: 38 },
    { 月份: '10月', 用电量: 31 }, { 月份: '11月', 用电量: 30 }, { 月份: '12月', 用电量: 34 },
  ];
  const total = data.reduce((s, d) => s + d.用电量, 0);
  const peak = data.reduce((a, b) => (b.用电量 > a.用电量 ? b : a));
  return (
    <Stack>
      <Chart type="bar" data={data} x="月份" y={['用电量']} unit="万度" />
      <Stack row>
        <Stat label="最高月份" value={peak.月份} unit={`${peak.用电量} 万度`} tone="warning" />
        <Stat label="全年合计" value={total} unit="万度" />
        <Stat label="月均" value={(total / data.length).toFixed(1)} unit="万度" />
      </Stack>
    </Stack>
  );
}
