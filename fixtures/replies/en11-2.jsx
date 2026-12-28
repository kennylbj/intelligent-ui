export default function App() {
  const [amount, setAmount] = useState(100000);
  const [rate, setRate] = useState(3.6);
  const months = 12;

  const fmt = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const r = rate / 100 / 12;
  const payment = r === 0 ? amount / months : (amount * r) / (1 - Math.pow(1 + r, -months));

  const rows = [];
  let bal = amount;
  let totalInterest = 0;
  for (let m = 1; m <= months; m++) {
    const interest = bal * r;
    let principal, pay;
    if (m === months) {
      principal = bal;
      pay = principal + interest;
    } else {
      principal = payment - interest;
      pay = payment;
    }
    bal = Math.max(0, bal - principal);
    totalInterest += interest;
    rows.push({
      Month: m,
      Payment: fmt(pay),
      Principal: fmt(principal),
      Interest: fmt(interest),
      Balance: fmt(bal),
    });
  }

  return (
    <Stack>
      <Section title="Loan terms">
        <NumberInput label="Loan amount" value={amount} onChange={setAmount} min={1000} max={1000000} step={1000} unit="USD" />
        <Slider label="Annual interest rate" value={rate} onChange={setRate} min={0} max={15} step={0.1} unit="%" />
        <Text content="Term: 12 monthly payments" muted />
      </Section>
      <Section title="Summary">
        <Stack row>
          <Stat label="Monthly payment" value={fmt(payment)} />
          <Stat label="Total interest" value={fmt(totalInterest)} />
          <Stat label="Total paid" value={fmt(amount + totalInterest)} />
        </Stack>
      </Section>
      <Section title="Payment schedule">
        <Table
          columns={[
            { key: 'Month', title: 'Month' },
            { key: 'Payment', title: 'Payment' },
            { key: 'Principal', title: 'Principal' },
            { key: 'Interest', title: 'Interest' },
            { key: 'Balance', title: 'Balance' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
