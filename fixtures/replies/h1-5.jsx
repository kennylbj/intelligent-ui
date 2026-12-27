const round2 = (x) => Math.round(x * 100 * (1 + Number.EPSILON)) / 100;

const fmt = (x) =>
  Number(x).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function App() {
  const [amountWan, setAmountWan] = useState(100);
  const [annualRate, setAnnualRate] = useState(3.6);

  const safeAmountWan = Number.isFinite(amountWan) ? Math.max(0, amountWan) : 0;
  const safeRate = Number.isFinite(annualRate) ? Math.max(0, annualRate) : 0;
  const principalTotal = round2(safeAmountWan * 10000);
  const months = 12;
  const monthlyRate = safeRate / 100 / 12;

  const monthlyPayment =
    monthlyRate === 0
      ? round2(principalTotal / months)
      : round2(
          (principalTotal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
            (Math.pow(1 + monthlyRate, months) - 1)
        );

  const schedule = [];
  let remaining = principalTotal;

  for (let period = 1; period <= months; period += 1) {
    const interest = round2(remaining * monthlyRate);
    let principal;
    let payment;

    if (period === months) {
      principal = remaining;
      payment = round2(principal + interest);
      remaining = 0;
    } else {
      principal = round2(monthlyPayment - interest);
      payment = round2(principal + interest);
      remaining = round2(remaining - principal);
    }

    schedule.push({
      period,
      payment,
      principal,
      interest,
      remaining,
    });
  }

  const totalInterest = round2(
    schedule.reduce((sum, row) => sum + row.interest, 0)
  );
  const totalPayment = round2(
    schedule.reduce((sum, row) => sum + row.payment, 0)
  );
  const lastPayment = schedule[schedule.length - 1].payment;
  const tailDiff = round2(lastPayment - monthlyPayment);

  const tailNote =
    tailDiff === 0
      ? '每期月供相同，最后一期按剩余本金结清。'
      : `最后一期按剩余本金结清，末期月供 ${fmt(lastPayment)} 元，较常规月供${tailDiff > 0 ? '多' : '少'} ${fmt(Math.abs(tailDiff))} 元。`;

  const columns = [
    { key: 'period', title: '期数' },
    { key: 'payment', title: '月供（元）' },
    { key: 'principal', title: '本金（元）' },
    { key: 'interest', title: '利息（元）' },
    { key: 'balance', title: '剩余本金（元）' },
  ];

  const rows = schedule.map((row) => ({
    period: row.period,
    payment: fmt(row.payment),
    principal: fmt(row.principal),
    interest: fmt(row.interest),
    balance: fmt(row.remaining),
  }));

  return (
    <Stack>
      <Section title="贷款参数">
        <Stack row>
          <NumberInput
            label="贷款金额"
            value={amountWan}
            min={1}
            max={10000}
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
        </Stack>
        <Text
          content="期限 12 个月 · 等额本息（每月还款额基本固定，利息逐月减少）"
          muted
        />
      </Section>

      <Section title="还款概览">
        <Stack row>
          <Stat label="每月月供" value={fmt(monthlyPayment)} unit="元" />
          <Stat label="总利息" value={fmt(totalInterest)} unit="元" />
          <Stat label="还款总额" value={fmt(totalPayment)} unit="元" />
        </Stack>
        <Note text={tailNote} tone="info" />
      </Section>

      <Section title="还款计划表">
        <Table columns={columns} rows={rows} />
      </Section>
    </Stack>
  );
}
