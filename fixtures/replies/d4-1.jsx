export default function App() {
  const deposits = 5230;   // 亿元
  const mom = 1.2;         // %
  const loans = 4180;      // 亿元
  const npl = 0.92;        // %
  const clients = 36.5;    // 万户

  const prevDeposits = deposits / (1 + mom / 100);
  const momDelta = deposits - prevDeposits;
  const ldr = (loans / deposits) * 100;
  const nplBalance = (loans * npl) / 100;
  const perClient = deposits / clients;

  const chartData = [
    { name: '存款余额', 余额: deposits },
    { name: '上月存款', 余额: Number(prevDeposits.toFixed(1)) },
    { name: '贷款余额', 余额: loans },
  ];

  return (
    <Stack>
      <Section title="核心指标">
        <Stack row>
          <Stat label="存款余额" value={deposits} unit="亿元" />
          <Stat label="较上月" value={'+' + mom + '%'} unit={'约 +' + momDelta.toFixed(1) + ' 亿元'} tone="success" />
          <Stat label="贷款余额" value={loans} unit="亿元" />
          <Stat label="不良率" value={npl} unit="%" tone="warning" />
          <Stat label="客户数" value={clients} unit="万户" />
        </Stack>
      </Section>

      <Section title="派生指标（按上述数据换算）">
        <Stack row>
          <Stat label="存贷比" value={ldr.toFixed(1)} unit="%" />
          <Stat label="不良贷款余额" value={nplBalance.toFixed(1)} unit="亿元" tone="warning" />
          <Stat label="户均存款" value={perClient.toFixed(1)} unit="万元/户" />
          <Stat label="上月存款余额" value={prevDeposits.toFixed(1)} unit="亿元" />
        </Stack>
        <Note text="存贷比 = 贷款余额 / 存款余额；不良贷款余额 = 贷款余额 × 不良率；户均存款 = 存款余额 / 客户数；上月存款余额按环比增速倒推。" tone="info" />
      </Section>

      <Chart type="bar" data={chartData} x="name" y={['余额']} unit="亿元" />
    </Stack>
  );
}
