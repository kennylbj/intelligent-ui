export default function App() {
  const deposit = 5230;      // 存款余额（亿元）
  const momGrowth = 0.012;   // 较上月增长
  const loan = 4180;         // 贷款余额（亿元）
  const nplRatio = 0.0092;   // 不良率
  const customers = 36.5;    // 客户数（万户）

  const prevDeposit = deposit / (1 + momGrowth);
  const depositAdd = deposit - prevDeposit;
  const nplBalance = loan * nplRatio;
  const ldr = loan / deposit;
  const perCustomer = deposit / customers;

  const depositTrend = [
    { month: '上月（测算）', balance: Number(prevDeposit.toFixed(2)) },
    { month: '本月', balance: deposit },
  ];

  const derived = [
    { name: '存款较上月增加', value: `+${depositAdd.toFixed(2)} 亿元（+${(momGrowth * 100).toFixed(1)}%）` },
    { name: '不良贷款余额（测算）', value: `${nplBalance.toFixed(2)} 亿元` },
    { name: '贷存比（测算）', value: `${(ldr * 100).toFixed(1)}%` },
    { name: '户均存款（测算）', value: `${perCustomer.toFixed(1)} 万元/户` },
  ];

  return (
    <Stack>
      <Stack direction="row">
        <Stat label="存款余额" value={deposit} unit="亿元" />
        <Stat label="贷款余额" value={loan} unit="亿元" />
        <Stat label="不良率" value={0.92} unit="%" />
        <Stat label="客户数" value={customers} unit="万户" />
      </Stack>
      <Section title="存款变动">
        <Chart type="bar" data={depositTrend} x="month" y={['balance']} unit="亿元" />
        <Note text={`较上月增加约 ${depositAdd.toFixed(2)} 亿元，环比 +${(momGrowth * 100).toFixed(1)}%；上月余额由环比倒推。`} />
      </Section>
      <Section title="衍生指标">
        <Table rows={derived} columns={[{ key: 'name', title: '指标' }, { key: 'value', title: '数值' }]} />
        <Note text="衍生指标由上述四项数据测算，仅供参考，口径以贵行定义为准。" tone="info" />
      </Section>
    </Stack>
  );
}
