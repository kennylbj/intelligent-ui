export default function App() {
  const [usage, setUsage] = useState(500);

  const tier1 = Math.min(usage, 200);
  const tier2 = Math.max(0, Math.min(usage, 400) - 200);
  const tier3 = Math.max(0, usage - 400);

  const cost1 = tier1 * 0.5;
  const cost2 = tier2 * 0.55;
  const cost3 = tier3 * 0.8;
  const total = cost1 + cost2 + cost3;

  const rows = [
    { tier: '第一档（0–200 度）', usage: tier1, price: '0.5', cost: cost1.toFixed(2) },
    { tier: '第二档（200–400 度）', usage: tier2, price: '0.55', cost: cost2.toFixed(2) },
    { tier: '第三档（400 度以上）', usage: tier3, price: '0.8', cost: cost3.toFixed(2) },
  ];

  return (
    <Stack>
      <Section title="月用电量">
        <Slider
          label="拖动调整"
          value={usage}
          min={0}
          max={1000}
          step={1}
          unit="度"
          onChange={setUsage}
        />
        <NumberInput
          label="精确输入"
          value={usage}
          min={0}
          max={1000}
          step={1}
          unit="度"
          onChange={setUsage}
        />
      </Section>

      <Section title="费用汇总">
        <Stack direction="row">
          <Stat label="第一档费用" value={cost1.toFixed(2)} unit="元" />
          <Stat label="第二档费用" value={cost2.toFixed(2)} unit="元" />
          <Stat label="第三档费用" value={cost3.toFixed(2)} unit="元" />
          <Stat
            label="总电费"
            value={total.toFixed(2)}
            unit="元"
            tone={usage > 400 ? 'warning' : 'success'}
          />
        </Stack>
      </Section>

      <Section title="分档明细">
        <Table
          columns={[
            { key: 'tier', title: '档位' },
            { key: 'usage', title: '用量（度）' },
            { key: 'price', title: '单价（元/度）' },
            { key: 'cost', title: '费用（元）' },
          ]}
          rows={rows}
        />
      </Section>

      <Note
        text={`当前用电量 ${usage} 度，总电费 ${total.toFixed(2)} 元。`}
        tone="info"
      />
    </Stack>
  );
}
