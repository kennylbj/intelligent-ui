export default function App() {
  const [income, setIncome] = useState(20000);

  const brackets = [
    { upTo: 3000, rate: 0.03, deduct: 0, label: '不超过 3000 元' },
    { upTo: 12000, rate: 0.10, deduct: 210, label: '超过 3000 至 12000 元' },
    { upTo: 25000, rate: 0.20, deduct: 1410, label: '超过 12000 至 25000 元' },
    { upTo: 35000, rate: 0.25, deduct: 2660, label: '超过 25000 至 35000 元' },
    { upTo: Infinity, rate: 0.30, deduct: 4410, label: '超过 35000 元' },
  ];

  const taxable = Math.max(0, income - 5000);
  const b = brackets.find((x) => taxable <= x.upTo);
  const tax = taxable > 0 ? Math.max(0, taxable * b.rate - b.deduct) : 0;
  const net = income - tax;
  const fmt = (n) => n.toFixed(2);

  const rows = brackets.map((x) => ({
    级距: x.label,
    税率: `${(x.rate * 100).toFixed(0)}%`,
    速算扣除数: fmt(x.deduct),
  }));

  return (
    <Stack>
      <Section title="月收入">
        <Slider label="月收入" value={income} onChange={setIncome} min={0} max={100000} step={500} unit="元" />
        <NumberInput label="精确输入" value={income} onChange={setIncome} min={0} max={1000000} step={100} unit="元" />
      </Section>

      <Section title="计算结果">
        <Stack row>
          <Stat label="应纳税所得额" value={fmt(taxable)} unit="元" />
          <Stat label="适用税率" value={`${(b.rate * 100).toFixed(0)}%`} />
          <Stat label="速算扣除数" value={fmt(b.deduct)} unit="元" />
          <Stat label="应纳个税" value={fmt(tax)} unit="元" tone={tax > 0 ? 'warning' : 'success'} />
          <Stat label="税后到手" value={fmt(net)} unit="元" tone="success" />
        </Stack>
        <Note text={`个税 = 应纳税所得额 × 税率 − 速算扣除数 = ${fmt(taxable)} × ${(b.rate * 100).toFixed(0)}% − ${fmt(b.deduct)} = ${fmt(tax)} 元`} />
      </Section>

      <Section title="税率表（月度）">
        <Table
          columns={[
            { key: '级距', title: '应纳税所得额' },
            { key: '税率', title: '税率' },
            { key: '速算扣除数', title: '速算扣除数（元）' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
