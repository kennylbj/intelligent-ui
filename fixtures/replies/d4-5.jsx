export default function App() {
  const sales = 5230;
  const mom = 1.2;
  const paid = 4180;
  const ret = 0.92;
  const customers = 36.5;
  const prev = sales / (1 + mom / 100);
  return (
    <Stack>
      <Section title="核心指标">
        <Stack row>
          <Stat label="销售额" value={sales} unit="亿元" />
          <Stat label="回款额" value={paid} unit="亿元" />
          <Stat label="退货率" value={ret} unit="%" tone={ret < 1 ? "success" : "warning"} />
          <Stat label="客户数" value={customers} unit="万户" />
        </Stack>
      </Section>
      <Note text={`销售额较上月增加 ${(sales - prev).toFixed(1)} 亿元，环比 +${mom}%`} tone="info" />
    </Stack>
  );
}
