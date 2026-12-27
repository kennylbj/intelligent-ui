export default function App() {
  const [principal, setPrincipal] = useState(1000000);
  const [annualRate, setAnnualRate] = useState(3.6);
  const [months, setMonths] = useState(12);

  const fmt = (v) => v.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  const n = Math.max(1, Math.round(months));
  const r = annualRate / 100 / 12;
  const payment = r === 0
    ? principal / n
    : principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);

  const rows = [];
  let balance = principal;
  let totalInterest = 0;

  for (let i = 1; i <= n; i++) {
    const interest = balance * r;
    let principalPart = payment - interest;
    let actualPayment = payment;

    if (i === n) {
      principalPart = balance;
      actualPayment = principalPart + interest;
    }

    balance = Math.max(0, balance - principalPart);
    totalInterest += interest;

    rows.push({
      period: i,
      payment: fmt(actualPayment),
      principal: fmt(principalPart),
      interest: fmt(interest),
      balance: fmt(balance)
    });
  }

  const columns = [
    { key: 'period', title: '期数' },
    { key: 'payment', title: '月供（元）' },
    { key: 'principal', title: '本金（元）' },
    { key: 'interest', title: '利息（元）' },
    { key: 'balance', title: '剩余本金（元）' }
  ];

  return (
    <Stack>
      <Section title="贷款参数">
        <NumberInput
          label="贷款金额"
          value={principal}
          onChange={setPrincipal}
          min={1000}
          step={10000}
          unit="元"
        />
        <NumberInput
          label="年利率"
          value={annualRate}
          onChange={setAnnualRate}
          min={0}
          max={100}
          step={0.1}
          unit="%"
        />
        <NumberInput
          label="期限"
          value={months}
          onChange={setMonths}
          min={1}
          max={360}
          step={1}
          unit="个月"
        />
      </Section>

      <Section title="汇总">
        <Stack row>
          <Stat label="每月月供" value={fmt(payment)} unit="元" />
          <Stat label="总利息" value={fmt(totalInterest)} unit="元" />
          <Stat label="还款总额" value={fmt(principal + totalInterest)} unit="元" />
        </Stack>
      </Section>

      <Section title="还款计划表">
        <Table columns={columns} rows={rows} />
      </Section>

      <Note text="最后一期已做尾差调整，确保剩余本金归零。金额四舍五入到分。" tone="info" />
    </Stack>
  );
}
