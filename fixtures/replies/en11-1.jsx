const fmt = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = (x) => Math.round(x * 100) / 100;

export default function App() {
  const [amount, setAmount] = useState(100000);
  const [rate, setRate] = useState(3.6);

  const n = 12;
  const r = rate / 100 / 12;
  const pay = r === 0 ? amount / n : (amount * r) / (1 - Math.pow(1 + r, -n));

  let bal = amount;
  let totalInterest = 0;
  const rows = [];
  for (let m = 1; m <= n; m++) {
    const interest = r2(bal * r);
    const principal = m === n ? bal : r2(pay - interest);
    const paid = r2(principal + interest);
    bal = r2(bal - principal);
    totalInterest = r2(totalInterest + interest);
    rows.push({
      month: m,
      payment: fmt(paid),
      principal: fmt(principal),
      interest: fmt(interest),
      balance: fmt(bal),
    });
  }

  const columns = [
    { key: 'month', title: 'Month' },
    { key: 'payment', title: 'Payment (USD)' },
    { key: 'principal', title: 'Principal (USD)' },
    { key: 'interest', title: 'Interest (USD)' },
    { key: 'balance', title: 'Balance (USD)' },
  ];

  return (
    <Stack>
      <Section title="Loan">
        <NumberInput label="Loan amount" value={amount} onChange={setAmount} min={1000} max={10000000} step={1000} unit="USD" />
        <Slider label="Annual interest rate" value={rate} onChange={setRate} min={0} max={12} step={0.1} unit="%" />
      </Section>
      <Stack row>
        <Stat label="Monthly payment" value={fmt(r2(pay))} unit="USD" />
        <Stat label="Total interest" value={fmt(totalInterest)} unit="USD" />
        <Stat label="Total paid" value={fmt(r2(amount + totalInterest))} unit="USD" />
      </Stack>
      <Section title="Payment schedule — 12 months">
        <Table columns={columns} rows={rows} />
      </Section>
    </Stack>
  );
}
