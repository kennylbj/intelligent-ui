export default function App() {
  const sales = 5230;      // 销售额（亿元）
  const paid = 4180;         // 回款额（亿元）
  const ret = 0.92;          // 退货率（%）
  const customers = 36.5;    // 客户数（万户）
  const growth = 1.2;        // 较上月增幅（%）

  const prevSales = sales / (1 + growth / 100);
  const retPaid = paid * ret / 100;
  const chartData = [
    { name: '销售额', value: sales },
    { name: '回款额', value: paid },
  ];

  return (
    <Stack>
      <Section title="规模指标">
        <Stack row>
          <Stat label="销售额" value={sales} unit="亿元" />
          <Stat label="回款额" value={paid} unit="亿元" />
          <Stat label="回款率" value={(paid / sales * 100).toFixed(1)} unit="%" />
        </Stack>
        <Stack row>
          <Stat label="销售额较上月增量" value={(sales - prevSales).toFixed(1)} unit="亿元" tone="success" />
          <Stat label="上月销售额" value={prevSales.toFixed(1)} unit="亿元" />
        </Stack>
      </Section>

      <Section title="商品质量">
        <Stack row>
          <Stat label="退货率" value={ret} unit="%" />
          <Stat label="退货金额" value={retPaid.toFixed(1)} unit="亿元" />
        </Stack>
      </Section>

      <Section title="客户">
        <Stack row>
          <Stat label="客户数" value={customers} unit="万户" />
          <Stat label="户均销售额" value={(sales / customers).toFixed(1)} unit="万元/户" />
        </Stack>
      </Section>

      <Chart type="bar" data={chartData} x="name" y={['value']} unit="亿元" />
    </Stack>
  );
}
