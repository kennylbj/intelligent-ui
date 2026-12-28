export default function App() {
  const [loan, setLoan] = useState(300000);
  const [rate, setRate] = useState(6);
  const [years, setYears] = useState(30);

  const months = years * 12;
  const r = rate / 100 / 12;
  const payment = r === 0 ? loan / months : (loan * r) / (1 - Math.pow(1 + r, -months));
  const money = (n) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });

  return (
    <Stack>
      <Section title="Loan details">
        <NumberInput label="Loan amount" value={loan} onChange={setLoan} min={10000} max={2000000} step={10000} unit="USD" />
        <Slider label="Annual interest rate" value={rate} onChange={setRate} min={0} max={15} step={0.1} unit="%" />
        <Slider label="Term" value={years} onChange={setYears} min={1} max={40} step={1} unit="years" />
      </Section>
      <Section title="Result">
        <Stat label="Monthly payment" value={money(payment)} tone="success" />
        <Text content={`${months} equal monthly payments at ${rate}% per year`} muted />
      </Section>
    </Stack>
  );
}
