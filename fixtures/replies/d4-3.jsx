export default function App() {
  const deposit = 5230;      // 存款余额（亿元）
  const loan = 4180;         // 贷款余额（亿元）
  const npl = 0.92;          // 不良率（%）
  const customers = 36.5;    // 客户数（万户）
  const growth = 1.2;        // 较上月增幅（%）

  const prevDeposit = deposit / (1 + growth / 100);
  const nplLoan = loan * npl / 100;
  const chartData = [
    { name: '存款余额', value: deposit },
    { name: '贷款余额', value: loan },
  ];

  return (
    <Stack>
      <Section title="规模指标">
        <Stack row>
          <Stat label="存款余额" value={deposit} unit="亿元" />
          <Stat label="贷款余额" value={loan} unit="亿元" />
          <Stat label="存贷比" value={(loan / deposit * 100).toFixed(1)} unit="%" />
        </Stack>
        <Stack row>
          <Stat label="存款较上月增量" value={(deposit - prevDeposit).toFixed(1)} unit="亿元" tone="success" />
          <Stat label="上月存款余额" value={prevDeposit.toFixed(1)} unit="亿元" />
        </Stack>
      </Section>

      <Section title="资产质量">
        <Stack row>
          <Stat label="不良率" value={npl} unit="%" />
          <Stat label="不良贷款余额" value={nplLoan.toFixed(1)} unit="亿元" />
        </Stack>
      </Section>

      <Section title="客户">
        <Stack row>
          <Stat label="客户数" value={customers} unit="万户" />
          <Stat label="户均存款" value={(deposit / customers).toFixed(1)} unit="万元/户" />
        </Stack>
      </Section>

      <Chart type="bar" data={chartData} x="name" y={['value']} unit="亿元" />
    </Stack>
  );
}
