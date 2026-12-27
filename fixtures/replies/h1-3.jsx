export default function App() {
  const [principal, setPrincipal] = useState(1000000);
  const [annualRate, setAnnualRate] = useState(3.6);
  const [months, setMonths] = useState(12);
  const [showChart, setShowChart] = useState(true);

  const r = annualRate / 100 / 12;
  const n = Math.max(1, Math.round(months));
  const pow = Math.pow(1 + r, n);
  const pay = r === 0 ? principal / n : (principal * r * pow) / (pow - 1);

  const round2 = (v) => Math.round(v * 100) / 100;
  const fmt = (v) =>
    v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const rows = [];
  const chartData = [];
  let bal = principal;
  let totalInterest = 0;
  for (let i = 1; i <= n; i++) {
    const interest = bal * r;
    let prin = pay - interest;
    if (i === n) prin = bal;
    const end = i === n ? 0 : bal - prin;
    const payThis = i === n ? prin + interest : pay;
    totalInterest += interest;
    rows.push({
      period: String(i),
      月供: fmt(payThis),
      本金: fmt(prin),
      利息: fmt(interest),
      剩余本金: fmt(Math.max(end, 0)),
    });
    if (n <= 60) {
      chartData.push({ month: String(i), 本金: round2(prin), 利息: round2(interest) });
    }
    bal = end;
  }
  const totalPay = principal + totalInterest;

  return (
    <Stack>
      <Section title="参数">
        <NumberInput label="贷款金额" value={principal} min={10000} max={50000000} step={10000} unit="元" onChange={setPrincipal} />
        <Slider label="年利率" value={annualRate} min={0} max={12} step={0.05} unit="%" onChange={setAnnualRate} />
        <NumberInput label="期限" value={months} min={1} max={360} step={1} unit="月" onChange={setMonths} />
        <Switch label="显示本金/利息趋势图" value={showChart} onChange={setShowChart} />
      </Section>

      <Section title="结果概览">
        <Stack direction="row">
          <Stat label="每月月供" value={fmt(pay)} unit="元" />
          <Stat label="总利息" value={fmt(totalInterest)} unit="元" />
          <Stat label="还款总额" value={fmt(totalPay)} unit="元" />
          <Stat label="期数" value={n} unit="期" />
        </Stack>
        <Note text={`月利率 = ${annualRate}% ÷ 12 = ${(r * 100).toFixed(4)}%；月供 = 本金 × 月利率 × (1+月利率)^期数 ÷ [(1+月利率)^期数 − 1]。末期按尾差调整，剩余本金归零。`} tone="info" />
      </Section>

      {showChart && n <= 60 && (
        <Chart type="bar" data={chartData} x="month" y={['本金', '利息']} unit="元" />
      )}

      <Section title="还款计划表">
        <Table
          columns={[
            { key: 'period', title: '期数' },
            { key: '月供', title: '月供(元)' },
            { key: '本金', title: '本金(元)' },
            { key: '利息', title: '利息(元)' },
            { key: '剩余本金', title: '剩余本金(元)' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
