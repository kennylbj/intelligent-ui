export default function App() {
  const [amount, setAmount] = useState(100);
  const [rate, setRate] = useState(3.5);
  const [yearsStr, setYearsStr] = useState('20');

  const years = Number(yearsStr);
  const P = amount * 10000;
  const n = Math.max(1, Math.round(years * 12));
  const r = rate / 100 / 12;
  const factor = Math.pow(1 + r, n);
  const monthly = r === 0 ? P / n : (P * r * factor) / (factor - 1);
  const total = monthly * n;
  const interest = total - P;
  const fmt = (x) => x.toFixed(2);

  const options = [
    { value: '10', label: '10 年' },
    { value: '20', label: '20 年' },
    { value: '30', label: '30 年' },
  ];

  const data = [
    { name: '本金', value: Math.round(P) },
    { name: '利息', value: Math.round(interest) },
  ];

  return (
    <Stack>
      <Section title="贷款参数">
        <NumberInput label="贷款金额" value={amount} onChange={setAmount} min={1} max={2000} step={1} unit="万元" />
        <NumberInput label="年利率" value={rate} onChange={setRate} min={0} max={20} step={0.05} unit="%" />
        <Select label="贷款年限" value={yearsStr} onChange={setYearsStr} options={options} />
      </Section>
      <Section title="计算结果（等额本息）">
        <Stat label="每月还款" value={fmt(monthly)} unit="元" />
        <Stat label="还款总额" value={fmt(total)} unit="元" />
        <Stat label="支付利息" value={fmt(interest)} unit="元" tone="warning" />
        <Text content={`共还款 ${n} 期，利息约占总还款的 ${total > 0 ? ((interest / total) * 100).toFixed(1) : '0.0'}%。`} muted />
      </Section>
      <Chart type="pie" data={data} x="name" y={['value']} unit="元" />
    </Stack>
  );
}
