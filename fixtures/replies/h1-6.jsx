export default function App() {
  const [amountWan, setAmountWan] = useState(100);
  const [ratePct, setRatePct] = useState(3.6);
  const months = 12;

  const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
  const fmt = (v) => round2(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  const loan = Math.max(0, Number(amountWan) || 0) * 10000;
  const annualRate = Math.max(0, Number(ratePct) || 0);
  const monthlyRate = annualRate / 100 / 12;
  const factor = Math.pow(1 + monthlyRate, months);
  const rawPayment = monthlyRate === 0
    ? loan / months
    : loan * monthlyRate * factor / (factor - 1);
  const monthlyPayment = round2(rawPayment);

  let balance = loan;
  const rows = [];
  for (let period = 1; period <= months; period++) {
    const interest = round2(balance * monthlyRate);
    let principalPart;
    let payment;
    if (period === months) {
      principalPart = balance;
      payment = round2(principalPart + interest);
    } else {
      principalPart = round2(monthlyPayment - interest);
      payment = monthlyPayment;
    }
    balance = round2(balance - principalPart);
    if (Math.abs(balance) < 0.005) balance = 0;
    rows.push({
      period,
      payment: fmt(payment),
      principal: fmt(principalPart),
      interest: fmt(interest),
      balance: fmt(balance),
    });
  }

  return (
    <Stack>
      <Section title="贷款条件">
        <NumberInput
          label="贷款金额"
          value={amountWan}
          min={1}
          max={1000}
          step={10}
          unit="万元"
          onChange={setAmountWan}
        />
        <NumberInput
          label="年利率"
          value={ratePct}
          min={0}
          max={30}
          step={0.1}
          unit="%"
          onChange={setRatePct}
        />
        <Text content="期限 12 个月 · 等额本息" muted />
      </Section>

      <Section title="还款计划表">
        <Table
          columns={[
            { key: "period", title: "期数" },
            { key: "payment", title: "月供（元）" },
            { key: "principal", title: "本金（元）" },
            { key: "interest", title: "利息（元）" },
            { key: "balance", title: "剩余本金（元）" },
          ]}
          rows={rows}
        />
        <Text content="末期月供按剩余本金尾差调整，金额四舍五入到分。" muted />
      </Section>
    </Stack>
  );
}
