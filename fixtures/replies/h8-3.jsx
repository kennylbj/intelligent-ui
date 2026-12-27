export default function App() {
  const [usage, setUsage] = useState(500);

  const t1 = Math.min(usage, 200);
  const t2 = Math.max(0, Math.min(usage, 400) - 200);
  const t3 = Math.max(0, usage - 400);

  const c1 = t1 * 0.5;
  const c2 = t2 * 0.55;
  const c3 = t3 * 0.8;
  const total = c1 + c2 + c3;
  const avg = usage > 0 ? total / usage : 0;

  const round = (n) => Math.round(n * 100) / 100;

  const rows = [
    { tier: '第一档（200 度以内）', price: '0.50 元/度', qty: `${round(t1)} 度`, cost: `${c1.toFixed(2)} 元` },
    { tier: '第二档（201–400 度）', price: '0.55 元/度', qty: `${round(t2)} 度`, cost: `${c2.toFixed(2)} 元` },
    { tier: '第三档（400 度以上）', price: '0.80 元/度', qty: `${round(t3)} 度`, cost: `${c3.toFixed(2)} 元` },
  ];

  const chartData = [
    { name: '第一档', cost: round(c1) },
    { name: '第二档', cost: round(c2) },
    { name: '第三档', cost: round(c3) },
  ];

  return (
    <Stack>
      <Section title="月用电量">
        <Slider label="用电量" value={usage} onChange={setUsage} min={0} max={1000} step={10} unit="度" />
        <NumberInput label="精确输入" value={usage} onChange={setUsage} min={0} max={10000} step={10} unit="度" />
      </Section>

      <Section title="各档明细">
        <Table
          columns={[
            { key: 'tier', title: '档位' },
            { key: 'price', title: '单价' },
            { key: 'qty', title: '本档用量' },
            { key: 'cost', title: '本档费用' },
          ]}
          rows={rows}
        />
      </Section>

      <Section title="电费汇总">
        <Stack row>
          <Stat label="总电费" value={total.toFixed(2)} unit="元" />
          <Stat label="平均单价" value={avg.toFixed(3)} unit="元/度" />
          <Stat label="用电量" value={round(usage)} unit="度" />
        </Stack>
      </Section>

      <Chart type="bar" data={chartData} x="name" y={['cost']} unit="元" />
    </Stack>
  );
}
