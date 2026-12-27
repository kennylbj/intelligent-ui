export default function App() {
  const data = [
    { 月份: '1月', 余额: 1200 },
    { 月份: '2月', 余额: 1230 },
    { 月份: '3月', 余额: 1265 },
    { 月份: '4月', 余额: 1290 },
    { 月份: '5月', 余额: 1340 },
    { 月份: '6月', 余额: 1388 },
  ];
  const first = data[0].余额;
  const last = data[data.length - 1].余额;
  return (
    <Stack>
      <Section title="2026 年 1–6 月贷款余额">
        <Chart type="line" data={data} x="月份" y={['余额']} unit="亿元" />
        <Stat label="半年净增" value={last - first} unit="亿元" />
        <Stat label="累计增幅" value={((last - first) / first * 100).toFixed(2)} unit="%" tone="success" />
        <Stat label="6月末余额" value={last} unit="亿元" />
      </Section>
    </Stack>
  );
}
