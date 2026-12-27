export default function App() {
  const [amountWan, setAmountWan] = useState(100);
  const [annualRate, setAnnualRate] = useState(3.6);
  const n = 12;

  const fmt = (cents) =>
    (cents / 100).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // 万元 -> 分：1 万元 = 10000 元 = 1000000 分
  const principalCents = Math.round(amountWan * 1000000);
  const r = annualRate / 100 / 12;
  const factor = Math.pow(1 + r, n);

  const monthlyPayment =
    r === 0
      ? Math.round(principalCents / n)
      : Math.round((principalCents * r * factor) / (factor - 1));

  let balance = principalCents;
  let totalPayment = 0;
  let totalInterest = 0;
  const schedule = [];

  for (let i = 1; i <= n; i++) {
    const interest = Math.round(balance * r);
    let payment;
    let principalPart;

    if (i === n) {
      payment = balance + interest;
      principalPart = balance;
      balance = 0;
    } else {
      payment = monthlyPayment;
      principalPart = payment - interest;
      balance = balance - principalPart;
    }

    totalPayment += payment;
    totalInterest += interest;

    schedule.push({
      period: String(i),
      payment: fmt(payment),
      principal: fmt(principalPart),
      interest: fmt(interest),
      balance: fmt(balance),
    });
  }

  const rows = [
    ...schedule,
    {
      period: '合计',
      payment: fmt(totalPayment),
      principal: fmt(principalCents),
      interest: fmt(totalInterest),
      balance: '—',
    },
  ];

  return (
    <Stack>
      <Section title="贷款参数">
        <NumberInput
          label="贷款金额"
          value={amountWan}
          min={1}
          max={1000}
          step={1}
          unit="万元"
          onChange={setAmountWan}
        />
        <NumberInput
          label="年利率"
          value={annualRate}
          min={0}
          max={24}
          step={0.1}
          unit="%"
          onChange={setAnnualRate}
        />
        <Text content="期限固定为 12 个月，等额本息，按月计息。" muted />
      </Section>

      <Section title="还款概览">
        <Stack row>
          <Stat label="常规月供" value={fmt(monthlyPayment)} unit="元" />
          <Stat label="总利息" value={fmt(totalInterest)} unit="元" />
          <Stat label="总还款" value={fmt(totalPayment)} unit="元" />
        </Stack>
        <Note
          text="月供四舍五入到分；最后一期按剩余本金结清，金额可能与常规月供略有差异。"
          tone="info"
        />
      </Section>

      <Section title="还款计划表">
        <Table
          columns={[
            { key: 'period', title: '期数' },
            { key: 'payment', title: '月供（元）' },
            { key: 'principal', title: '本金（元）' },
            { key: 'interest', title: '利息（元）' },
            { key: 'balance', title: '剩余本金（元）' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
