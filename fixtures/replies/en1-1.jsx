export default function App() {
  const [loan, setLoan] = useState(300000);
  const [rate, setRate] = useState(6);
  const [years, setYears] = useState(30);

  const monthlyRate = rate / 100 / 12;
  const months = years * 12;
  const payment =
    months > 0
      ? monthlyRate === 0
        ? loan / months
        : (loan * monthlyRate * Math.pow(1 + monthlyRate, months)) /
          (Math.pow(1 + monthlyRate, months) - 1)
      : 0;

  const formatted = payment.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <Stack>
      <Section title="Mortgage calculator">
        <NumberInput
          label="Loan amount"
          value={loan}
          min={1000}
          max={5000000}
          step={1000}
          unit="USD"
          onChange={setLoan}
        />
        <NumberInput
          label="Annual interest rate"
          value={rate}
          min={0}
          max={30}
          step={0.1}
          unit="%"
          onChange={setRate}
        />
        <NumberInput
          label="Term"
          value={years}
          min={1}
          max={50}
          step={1}
          unit="years"
          onChange={setYears}
        />
        <Stat label="Monthly payment" value={formatted} unit="USD per month" />
      </Section>
    </Stack>
  );
}
