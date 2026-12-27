export default function App() {
  const [u, setU] = useState(500);
  const usage = Math.max(0, u);
  const t1 = Math.min(usage, 200);
  const t2 = Math.max(0, Math.min(usage, 400) - 200);
  const t3 = Math.max(0, usage - 400);
  const rows = [
    { tier: '第一档（0–200 度）', use: t1, price: 0.5, fee: t1 * 0.5 },
    { tier: '第二档（200–400 度）', use: t2, price: 0.55, fee: t2 * 0.55 },
    { tier: '第三档（400 度以上）', use: t3, price: 0.8, fee: t3 * 0.8 },
  ];
  const total = rows.reduce((s, r) => s + r.fee, 0);
  return (
    <Stack>
      <Section title="月用电量">
        <Slider label="用电量" value={u} onChange={setU} min={0} max={2000} step={1} unit="度" />
        <NumberInput label="用电量" value={u} onChange={setU} min={0} max={100000} step={1} unit="度" />
        <Stat label="总电费" value={total.toFixed(2)} unit="元" />
      </Section>
      <Table
        columns={[
          { key: 'tier', title: '档位' },
          { key: 'use', title: '本档用量（度）' },
          { key: 'price', title: '单价（元/度）' },
          { key: 'fee', title: '本档费用（元）' },
        ]}
        rows={rows.map(r => ({ ...r, use: +r.use.toFixed(2), fee: r.fee.toFixed(2) }))}
      />
    </Stack>
  );
}
