export default function App() {
  const [income, setIncome] = useState(20000);
  const setSafeIncome = (v) => setIncome(Math.max(0, Number.isFinite(v) ? v : 0));

  const threshold = 5000;
  const taxable = Math.max(income - threshold, 0);
  const brackets = [
    { limit: 3000, rate: 0.03, deduction: 0 },
    { limit: 12000, rate: 0.10, deduction: 210 },
    { limit: 25000, rate: 0.20, deduction: 1410 },
    { limit: 35000, rate: 0.25, deduction: 2660 },
    { limit: Infinity, rate: 0.30, deduction: 4410 }
  ];
  const bracket = income <= threshold ? null : brackets.find((b) => taxable <= b.limit);
  const tax = bracket ? Math.max(taxable * bracket.rate - bracket.deduction, 0) : 0;
  const net = income - tax;
  const fmt = (n) => n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });

  return (
    <Stack>
      <Section title="月收入">
        <Slider label="月收入" value={income} onChange={setSafeIncome} min={0} max={100000} step={1000} unit="元" />
        <NumberInput label="精确输入" value={income} onChange={setSafeIncome} min={0} max={100000} step={100} unit="元" />
      </Section>

      <Section title="计算结果">
        <Stack row>
          <Stat label="应纳税所得额" value={fmt(taxable)} unit="元" />
          <Stat label="每月应纳个税" value={fmt(tax)} unit="元" tone={tax > 0 ? 'warning' : 'success'} />
          <Stat label="税后收入" value={fmt(net)} unit="元" tone="success" />
        </Stack>
        <Note
          text={bracket
            ? `适用税率 ${bracket.rate * 100}%，速算扣除数 ${fmt(bracket.deduction)} 元`
            : '未超过 5000 元起征点，无需缴纳个税'}
          tone="info"
        />
      </Section>
    </Stack>
  );
}
