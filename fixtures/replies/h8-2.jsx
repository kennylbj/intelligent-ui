export default function App() {
  const [usage, setUsage] = useState(500);
  const t1 = Math.min(usage, 200);
  const t2 = Math.min(Math.max(usage - 200, 0), 200);
  const t3 = Math.max(usage - 400, 0);
  const c1 = t1 * 0.5;
  const c2 = t2 * 0.55;
  const c3 = t3 * 0.8;
  const total = c1 + c2 + c3;
  const marginal = usage < 200 ? 0.5 : usage < 400 ? 0.55 : 0.8;

  const rows = [
    { tier: '第一档（0–200 度）', usage: t1 + ' 度', price: '0.5 元/度', cost: c1.toFixed(2) + ' 元' },
    { tier: '第二档（200–400 度）', usage: t2 + ' 度', price: '0.55 元/度', cost: c2.toFixed(2) + ' 元' },
    { tier: '第三档（400 度以上）', usage: t3 + ' 度', price: '0.8 元/度', cost: c3.toFixed(2) + ' 元' },
    { tier: '合计', usage: usage + ' 度', price: '—', cost: total.toFixed(2) + ' 元' },
  ];
  const chartData = [
    { name: '第一档', 用量: t1 },
    { name: '第二档', 用量: t2 },
    { name: '第三档', 用量: t3 },
  ];

  return (
    <Stack>
      <Section title="用电量">
        <Slider label="月用电量" value={usage} onChange={setUsage} min={0} max={1000} step={1} unit="度" />
        <NumberInput label="精确输入" value={usage} onChange={setUsage} min={0} max={1000} step={1} unit="度" />
      </Section>
      <Section title="关键数字">
        <Stat label="总电费" value={total.toFixed(2)} unit="元" />
        <Stat label="平均每度" value={usage > 0 ? (total / usage).toFixed(3) : '0.000'} unit="元/度" />
        <Stat label="下一度电价" value={marginal} unit="元/度" />
      </Section>
      <Table
        columns={[
          { key: 'tier', title: '档位' },
          { key: 'usage', title: '本档用量' },
          { key: 'price', title: '单价' },
          { key: 'cost', title: '本档费用' },
        ]}
        rows={rows}
      />
      <Chart type="bar" data={chartData} x="name" y={['用量']} unit="度" />
      <Note
        text={
          usage === 0
            ? '当前用电量为 0，无电费。'
            : `用电 ${usage} 度时：第一档 ${t1} 度、第二档 ${t2} 度、第三档 ${t3} 度，总电费 ${total.toFixed(2)} 元。`
        }
        tone="info"
      />
    </Stack>
  );
}
