export default function App() {
  const sales = 5230;      // 销售额（亿元）
  const momGrowth = 0.012;   // 较上月增长
  const paid = 4180;         // 回款额（亿元）
  const retRatio = 0.0092;   // 退货率
  const customers = 36.5;    // 客户数（万户）

  const prevSales = sales / (1 + momGrowth);
  const salesAdd = sales - prevSales;
  const retBalance = paid * retRatio;
  const ldr = paid / sales;
  const perCustomer = sales / customers;

  const salesTrend = [
    { month: '上月（测算）', balance: Number(prevSales.toFixed(2)) },
    { month: '本月', balance: sales },
  ];

  const derived = [
    { name: '销售额较上月增加', value: `+${salesAdd.toFixed(2)} 亿元（+${(momGrowth * 100).toFixed(1)}%）` },
    { name: '退货金额（测算）', value: `${retBalance.toFixed(2)} 亿元` },
    { name: '贷存比（测算）', value: `${(ldr * 100).toFixed(1)}%` },
    { name: '户均销售额（测算）', value: `${perCustomer.toFixed(1)} 万元/户` },
  ];

  return (
    <Stack>
      <Stack direction="row">
        <Stat label="销售额" value={sales} unit="亿元" />
        <Stat label="回款额" value={paid} unit="亿元" />
        <Stat label="退货率" value={0.92} unit="%" />
        <Stat label="客户数" value={customers} unit="万户" />
      </Stack>
      <Section title="销售额变动">
        <Chart type="bar" data={salesTrend} x="month" y={['balance']} unit="亿元" />
        <Note text={`较上月增加约 ${salesAdd.toFixed(2)} 亿元，环比 +${(momGrowth * 100).toFixed(1)}%；上月余额由环比倒推。`} />
      </Section>
      <Section title="衍生指标">
        <Table rows={derived} columns={[{ key: 'name', title: '指标' }, { key: 'value', title: '数值' }]} />
        <Note text="衍生指标由上述四项数据测算，仅供参考，口径以贵行定义为准。" tone="info" />
      </Section>
    </Stack>
  );
}
