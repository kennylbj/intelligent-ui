export default function App() {
  const [income, setIncome] = useState(20000);
  const base = 5000;
  const taxable = Math.max(income - base, 0);
  const brackets = [
    { range: '不超过 3,000', rate: 0.03, ded: 0, limit: 3000, rateText: '3%' },
    { range: '3,000 ~ 12,000', rate: 0.10, ded: 210, limit: 12000, rateText: '10%' },
    { range: '12,000 ~ 25,000', rate: 0.20, ded: 1410, limit: 25000, rateText: '20%' },
    { range: '25,000 ~ 35,000', rate: 0.25, ded: 2660, limit: 35000, rateText: '25%' },
    { range: '超过 35,000', rate: 0.30, ded: 4410, limit: Infinity, rateText: '30%' }
  ];
  const cur = brackets.find((b) => taxable <= b.limit) || brackets[brackets.length - 1];
  const tax = taxable > 0 ? Math.max(taxable * cur.rate - cur.ded, 0) : 0;
  const net = income - tax;
  const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('zh-CN');

  const rows = brackets.map((b) => ({
    range: b.range,
    rate: b.rateText,
    ded: b.ded.toLocaleString('zh-CN'),
    current: taxable > 0 && b === cur ? '✓' : ''
  }));

  const chartData = [
    { name: '税后收入', 金额: Math.round(net * 100) / 100 },
    { name: '个税', 金额: Math.round(tax * 100) / 100 }
  ];

  return (
    <Stack>
      <Section title="收入设置">
        <NumberInput label="月收入" value={income} onChange={setIncome} min={0} max={200000} step={500} unit="元" />
        <Slider label="月收入（滑块）" value={income} onChange={setIncome} min={0} max={100000} step={500} unit="元" />
      </Section>

      <Section title="计算结果">
        <Stat label="应纳税所得额" value={fmt(taxable)} unit="元" />
        <Stat label="应交个税" value={fmt(tax)} unit="元" tone="warning" />
        <Stat label="税后收入" value={fmt(net)} unit="元" tone="success" />
        {taxable <= 0 ? (
          <Note text="月收入未超过 5000 元起征点，无需缴纳个税。" tone="success" />
        ) : (
          <Note text={`适用第 ${brackets.indexOf(cur) + 1} 档：税率 ${cur.rateText}，速算扣除数 ${cur.ded.toLocaleString('zh-CN')} 元。`} tone="info" />
        )}
      </Section>

      <Section title="收入构成">
        <Chart type="bar" data={chartData} x="name" y={['金额']} unit="元" />
      </Section>

      <Section title="税率表与速算扣除数">
        <Table
          columns={[
            { key: 'range', title: '应纳税所得额（元）' },
            { key: 'rate', title: '税率' },
            { key: 'ded', title: '速算扣除数（元）' },
            { key: 'current', title: '当前档' }
          ]}
          rows={rows}
        />
        <Text content="计算公式：应交个税 = 应纳税所得额 × 税率 − 速算扣除数；应纳税所得额 = 月收入 − 5000。" muted />
      </Section>
    </Stack>
  );
}
