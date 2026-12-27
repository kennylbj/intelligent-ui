export default function App() {
  const [loan, setLoan] = useState(100);
  const [rate, setRate] = useState(3.5);
  const [years, setYears] = useState(30);

  const safeLoan = Math.max(0, Number(loan) || 0);
  const safeRate = Math.max(0, Number(rate) || 0);
  const safeYears = Math.max(1, Number(years) || 1);

  const principal = safeLoan * 10000;
  const months = safeYears * 12;
  const monthlyRate = safeRate / 100 / 12;
  const factor = Math.pow(1 + monthlyRate, months);

  const monthly =
    monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate * factor) / (factor - 1);

  const payment = monthly.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <Stack>
      <Section title="等额本息月供">
        <Stat label="每月还款" value={payment} unit="元" />
      </Section>
      <Section title="贷款参数">
        <NumberInput label="贷款金额" value={loan} onChange={setLoan} min={1} max={1000} step={1} unit="万元" />
        <NumberInput label="年利率" value={rate} onChange={setRate} min={0} max={20} step={0.01} unit="%" />
        <NumberInput label="贷款年限" value={years} onChange={setYears} min={1} max={30} step={1} unit="年" />
      </Section>
    </Stack>
  );
}
