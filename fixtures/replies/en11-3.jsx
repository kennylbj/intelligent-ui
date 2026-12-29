export default function App() {
  const [amount, setAmount] = useState(100000);
  const [rate, setRate] = useState(3.6);
  const n = 12;
  const r = rate / 100 / 12;
  const pmt = r === 0 ? amount / n : (amount * r) / (1 - Math.pow(1 + r, -n));

  const money = (v) =>
    '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const rows = [];
  let bal = amount;
  let totalInterest = 0;
  for (let m = 1; m <= n; m++) {
    const interest = bal * r;
    const principalPart = Math.min(pmt - interest, bal);
    bal = m === n ? 0 : bal - principalPart;
    totalInterest += interest;
    rows.push({
      month: String(m),
      payment: money(principalPart + interest),
      principal: money(principalPart),
      interest: money(interest),
      balance: money(bal),
    });
  }

  return (
    <Stack>
      <Stack row>
        <NumberInput label="Loan amount" value={amount} min={1000} step={1000} unit="$" onChange={setAmount} />
        <NumberInput label="Annual rate" value={rate} min={0} max={30} step={0.1} unit="%" onChange={setRate} />
      </Stack>
      <Stack row>
        <Stat label="Monthly payment" value={money(pmt)} />
        <Stat label="Total interest" value={money(totalInterest)} />
        <Stat label="Total paid" value={money(amount + totalInterest)} />
      </Stack>
      <Table
        columns={[
          { key: 'month', title: 'Month' },
          { key: 'payment', title: 'Payment' },
          { key: 'principal', title: 'Principal' },
          { key: 'interest', title: 'Interest' },
          { key: 'balance', title: 'Balance' },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
