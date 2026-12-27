export default function App() {
  const data = [
    { month: '1月', balance: 1200 },
    { month: '2月', balance: 1230 },
    { month: '3月', balance: 1265 },
    { month: '4月', balance: 1290 },
    { month: '5月', balance: 1340 },
    { month: '6月', balance: 1388 },
  ];
  const inc = data.slice(1).map((d, i) => ({
    month: d.month,
    delta: d.balance - data[i].balance,
  }));
  const first = data[0].balance;
  const last = data[data.length - 1].balance;
  const net = last - first;
  const rate = (net / first) * 100;
  const avg = net / (data.length - 1);

  return (
    <Stack>
      <Stack row>
        <Stat label="6月末余额" value={last} unit="亿元" />
        <Stat label="半年净增" value={net} unit="亿元" tone="success" />
        <Stat label="累计增幅" value={rate.toFixed(2)} unit="%" tone="success" />
        <Stat label="月均增量" value={avg.toFixed(1)} unit="亿元" />
      </Stack>

      <Tabs>
        <TabItem label="余额趋势">
          <Chart type="line" data={data} x="month" y={['balance']} unit="亿元" />
        </TabItem>
        <TabItem label="月度增量">
          <Chart type="bar" data={inc} x="month" y={['delta']} unit="亿元" />
        </TabItem>
      </Tabs>

      <Section title="分月数据">
        <Table
          columns={[
            { key: 'month', title: '月份' },
            { key: 'balance', title: '余额（亿元）' },
            { key: 'delta', title: '较上月增量（亿元）' },
          ]}
          rows={data.map((d, i) => ({
            month: d.month,
            balance: d.balance,
            delta: i === 0 ? '—' : d.balance - data[i - 1].balance,
          }))}
        />
      </Section>
    </Stack>
  );
}
