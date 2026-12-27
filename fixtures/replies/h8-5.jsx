export default function App() {
  const [usage, setUsage] = useState(500);

  const t1 = Math.min(usage, 200);
  const t2 = Math.min(Math.max(usage - 200, 0), 200);
  const t3 = Math.max(usage - 400, 0);

  const c1 = t1 * 0.5;
  const c2 = t2 * 0.55;
  const c3 = t3 * 0.8;
  const total = c1 + c2 + c3;

  const rows = [
    { tier: '第一档', range: '0–200 度', usage: `${t1} 度`, price: '0.50 元/度', cost: `${c1.toFixed(2)} 元` },
    { tier: '第二档', range: '200–400 度', usage: `${t2} 度`, price: '0.55 元/度', cost: `${c2.toFixed(2)} 元` },
    { tier: '第三档', range: '400 度以上', usage: `${t3} 度`, price: '0.80 元/度', cost: `${c3.toFixed(2)} 元` },
  ];

  return (
    <Stack>
      <Section title="月用电量">
        <Stack row>
          <Slider label="拖动调整" value={usage} onChange={setUsage} min={0} max={1000} step={1} unit="度" />
          <NumberInput label="精确输入" value={usage} onChange={setUsage} min={0} max={1000} step={1} unit="度" />
        </Stack>
      </Section>

      <Stat label="总电费" value={total.toFixed(2)} unit="元" tone="success" />

      <Table
        columns={[
          { key: 'tier', title: '档位' },
          { key: 'range', title: '电量区间' },
          { key: 'usage', title: '本档用量' },
          { key: 'price', title: '单价' },
          { key: 'cost', title: '本档费用' },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
