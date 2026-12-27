export default function App() {
  const [amount, setAmount] = useState(100);
  const [rate, setRate] = useState(3.5);
  const [years, setYears] = useState(30);

  const P = amount * 10000;
  const r = rate / 100 / 12;
  const n = years * 12;
  const factor = Math.pow(1 + r, n);
  const payment = r === 0 ? P / n : (P * r * factor) / (factor - 1);
  const total = payment * n;
  const interest = total - P;

  const pie = [
    { name: '本金', amount: P },
    { name: '利息', amount: interest },
  ];

  return (
    <Stack>
      <Section title="贷款条件">
        <Slider label="贷款金额" value={amount} onChange={setAmount} min={10} max={500} step={1} unit="万元" />
        <Slider label="年利率" value={rate} onChange={setRate} min={0.1} max={10} step={0.05} unit="%" />
        <Slider label="贷款年限" value={years} onChange={setYears} min={1} max={40} step={1} unit="年" />
      </Section>

      <Section title="计算结果">
        <Stat label="每月还款" value={payment.toFixed(2)} unit="元" />
        <Stat label="还款总额" value={total.toFixed(2)} unit="元" />
        <Stat label="利息总额" value={interest.toFixed(2)} unit="元" tone="warning" />
        <Stat label="还款期数" value={n} unit="期" />
      </Section>

      <Chart type="pie" data={pie} x="name" y={['amount']} unit="元" />

      <Note
        text={`贷款 ${amount} 万元、年利率 ${rate}%、${years} 年（${n} 期），每月还款 ${payment.toFixed(2)} 元，其中利息共 ${interest.toFixed(2)} 元，约占总还款的 ${((interest / total) * 100).toFixed(1)}%。`}
        tone="info"
      />
    </Stack>
  );
}
