export default function App() {
  const [income, setIncome] = useState(20000);
  const brackets = [
    { level: 1, up: 3000, rate: 0.03, quick: 0, range: '不超过 3,000 元' },
    { level: 2, up: 12000, rate: 0.10, quick: 210, range: '3,000 ~ 12,000 元' },
    { level: 3, up: 25000, rate: 0.20, quick: 1410, range: '12,000 ~ 25,000 元' },
    { level: 4, up: 35000, rate: 0.25, quick: 2660, range: '25,000 ~ 35,000 元' },
    { level: 5, up: Infinity, rate: 0.30, quick: 4410, range: '超过 35,000 元' },
  ];
  const taxOf = (inc) => {
    const t = Math.max(inc - 5000, 0);
    if (t === 0) return 0;
    const b = brackets.find((x) => t <= x.up) || brackets[4];
    return Math.max(t * b.rate - b.quick, 0);
  };
  const round = (n) => Math.round(n * 100) / 100;
  const fmt = (n) => round(n).toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

  const taxable = Math.max(income - 5000, 0);
  const bracket = brackets.find((x) => taxable <= x.up) || brackets[4];
  const tax = taxOf(income);
  const net = income - tax;

  const rows = brackets.map((b) => ({
    级数: `第 ${b.level} 级`,
    区间: b.range,
    税率: `${(b.rate * 100).toFixed(0)}%`,
    速算扣除数: b.quick,
    当前: taxable > 0 && b.level === bracket.level ? '← 当前' : '',
  }));

  const chartData = [10000, 20000, 30000, 40000, 50000, 60000, 80000, 100000].map((v) => ({
    收入: `${v / 10000}万`,
    个税: Math.round(taxOf(v)),
  }));

  return (
    <Stack>
      <Section title="月收入（税前）">
        <Slider label="月收入" value={income} min={0} max={100000} step={100} unit="元" onChange={setIncome} />
        <NumberInput label="精确输入" value={income} min={0} max={10000000} step={100} unit="元" onChange={setIncome} />
        <Text content="默认已扣除 5000 元起征点，不考虑五险一金与专项附加扣除。" muted />
      </Section>

      <Section title="计算结果">
        {taxable === 0 ? (
          <Note text="扣除 5000 元后应纳税所得额为 0，本月无需缴纳个税。" tone="success" />
        ) : (
          <Note text={`扣除 5000 元后应纳税所得额为 ${fmt(taxable)} 元，适用第 ${bracket.level} 级：税率 ${(bracket.rate * 100).toFixed(0)}%，速算扣除数 ${bracket.quick} 元。`} tone="info" />
        )}
        <Stack direction="row">
          <Stat label="应纳税所得额" value={fmt(taxable)} unit="元" />
          <Stat label="应纳税额" value={fmt(tax)} unit="元" tone={tax > 0 ? 'warning' : 'success'} />
          <Stat label="税后收入" value={fmt(net)} unit="元" tone="success" />
          <Stat label="实际税负率" value={income > 0 ? fmt((tax / income) * 100) : 0} unit="%" />
        </Stack>
        <Text content={`计算公式：${fmt(taxable)} × ${(bracket.rate * 100).toFixed(0)}% − ${bracket.quick} = ${fmt(tax)} 元`} />
      </Section>

      <Section title="税率表（月度）">
        <Table
          columns={[
            { key: '级数', title: '级数' },
            { key: '区间', title: '应纳税所得额区间' },
            { key: '税率', title: '税率' },
            { key: '速算扣除数', title: '速算扣除数' },
            { key: '当前', title: '' },
          ]}
          rows={rows}
        />
      </Section>

      <Section title="不同收入下的个税">
        <Chart type="bar" data={chartData} x="收入" y={['个税']} unit="元" />
      </Section>
    </Stack>
  );
}
