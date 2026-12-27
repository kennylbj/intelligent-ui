export default function App() {
  const [usage, setUsage] = useState(500);
  const u = Math.max(0, usage);
  const t1 = Math.min(u, 200);
  const t2 = Math.max(0, Math.min(u, 400) - 200);
  const t3 = Math.max(0, u - 400);
  const c1 = t1 * 0.5;
  const c2 = t2 * 0.55;
  const c3 = t3 * 0.8;
  const total = c1 + c2 + c3;

  const rows = [
    { tier: '第一档', range: '0–200 度', usage: `${t1} 度`, price: '0.50 元/度', fee: `${c1.toFixed(2)} 元` },
    { tier: '第二档', range: '201–400 度', usage: `${t2} 度`, price: '0.55 元/度', fee: `${c2.toFixed(2)} 元` },
    { tier: '第三档', range: '400 度以上', usage: `${t3} 度`, price: '0.80 元/度', fee: `${c3.toFixed(2)} 元` },
  ];

  return (
    <Stack>
      <Section title="月用电量">
        <Slider label="用电量" value={usage} onChange={setUsage} min={0} max={1000} step={1} unit="度" />
        <NumberInput label="精确输入" value={usage} onChange={setUsage} min={0} max={5000} step={1} unit="度" />
      </Section>

      <Section title="电费汇总">
        <Stack row>
          <Stat label="总电费" value={total.toFixed(2)} unit="元" />
          <Stat label="平均电价" value={(u > 0 ? total / u : 0).toFixed(3)} unit="元/度" />
        </Stack>
        <Note text={`当前 ${u} 度：第一档 ${t1} 度，第二档 ${t2} 度，第三档 ${t3} 度。`} />
      </Section>

      <Section title="各档明细">
        <Table
          columns={[
            { key: 'tier', title: '档次' },
            { key: 'range', title: '电量区间' },
            { key: 'usage', title: '本档用量' },
            { key: 'price', title: '单价' },
            { key: 'fee', title: '本档费用' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
