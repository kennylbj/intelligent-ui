export default function App() {
  const saless = 5230;   // 亿元
  const mom = 1.2;         // %
  const paids = 4180;      // 亿元
  const ret = 0.92;        // %
  const clients = 36.5;    // 万户

  const prevSaless = saless / (1 + mom / 100);
  const momDelta = saless - prevSaless;
  const ldr = (paids / saless) * 100;
  const retBalance = (paids * ret) / 100;
  const perClient = saless / clients;

  const chartData = [
    { name: '销售额', 余额: saless },
    { name: '上月销售额', 余额: Number(prevSaless.toFixed(1)) },
    { name: '回款额', 余额: paids },
  ];

  return (
    <Stack>
      <Section title="核心指标">
        <Stack row>
          <Stat label="销售额" value={saless} unit="亿元" />
          <Stat label="较上月" value={'+' + mom + '%'} unit={'约 +' + momDelta.toFixed(1) + ' 亿元'} tone="success" />
          <Stat label="回款额" value={paids} unit="亿元" />
          <Stat label="退货率" value={ret} unit="%" tone="warning" />
          <Stat label="客户数" value={clients} unit="万户" />
        </Stack>
      </Section>

      <Section title="派生指标（按上述数据换算）">
        <Stack row>
          <Stat label="回款率" value={ldr.toFixed(1)} unit="%" />
          <Stat label="退货金额" value={retBalance.toFixed(1)} unit="亿元" tone="warning" />
          <Stat label="户均销售额" value={perClient.toFixed(1)} unit="万元/户" />
          <Stat label="上月销售额" value={prevSaless.toFixed(1)} unit="亿元" />
        </Stack>
        <Note text="回款率 = 回款额 / 销售额；退货金额 = 回款额 × 退货率；户均销售额 = 销售额 / 客户数；上月销售额按环比增速倒推。" tone="info" />
      </Section>

      <Chart type="bar" data={chartData} x="name" y={['余额']} unit="亿元" />
    </Stack>
  );
}
