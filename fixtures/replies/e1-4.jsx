export default function App() {
  const [amount, setAmount] = useState(100);
  const [annualRate, setAnnualRate] = useState(3.5);
  const [years, setYears] = useState("20");

  const months = Number(years) * 12;
  const principal = Math.max(0, amount) * 10000;
  const monthlyRate = Math.max(0, annualRate) / 100 / 12;
  const factor = Math.pow(1 + monthlyRate, months);
  const payment =
    monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate * factor) / (factor - 1);
  const monthlyPayment = Number.isFinite(payment) ? payment.toFixed(2) : "0.00";

  return (
    <Stack>
      <Section title="等额本息月供计算器">
        <NumberInput
          label="贷款金额"
          value={amount}
          onChange={setAmount}
          min={1}
          max={2000}
          step={1}
          unit="万元"
        />
        <NumberInput
          label="年利率"
          value={annualRate}
          onChange={setAnnualRate}
          min={0}
          max={20}
          step={0.01}
          unit="%"
        />
        <Select
          label="贷款年限"
          value={years}
          onChange={setYears}
          options={[
            { value: "10", label: "10 年" },
            { value: "20", label: "20 年" },
            { value: "30", label: "30 年" },
          ]}
        />
        <Stat label="每月还款" value={monthlyPayment} unit="元" />
      </Section>
    </Stack>
  );
}
