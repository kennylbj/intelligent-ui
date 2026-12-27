export default function App() {
  const deposit = 5230;
  const mom = 1.2;
  const loan = 4180;
  const npl = 0.92;
  const customers = 36.5;
  const prev = deposit / (1 + mom / 100);
  return (
    <Stack>
      <Section title="核心指标">
        <Stack row>
          <Stat label="存款余额" value={deposit} unit="亿元" />
          <Stat label="贷款余额" value={loan} unit="亿元" />
          <Stat label="不良率" value={npl} unit="%" tone={npl < 1 ? "success" : "warning"} />
          <Stat label="客户数" value={customers} unit="万户" />
        </Stack>
      </Section>
      <Note text={`存款余额较上月增加 ${(deposit - prev).toFixed(1)} 亿元，环比 +${mom}%`} tone="info" />
    </Stack>
  );
}
