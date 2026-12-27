export default function App() {
  const [amount, setAmount] = useState(100); // 万元
  const [rate, setRate] = useState(3.5); // %
  const [years, setYears] = useState(20); // 年

  const P = Math.max(1, amount) * 10000;
  const r = Math.max(0, rate) / 100 / 12;
  const n = years * 12;
  const monthly = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const total = monthly * n;
  const interest = total - P;

  const rows = [];
  let balance = P;
  let cum = 0;
  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      const i = balance * r;
      balance -= monthly - i;
      cum += i;
    }
    rows.push({
      年份: `${y}年`,
      剩余本金: Math.round(balance / 100) / 100,
      累计利息: Math.round(cum / 100) / 100,
    });
  }

  return (
    <Stack>
      <Section title="贷款参数">
        <NumberInput label="贷款金额" value={amount} min={1} max={1000} step={1} unit="万元" onChange={setAmount} />
        <NumberInput label="年利率" value={rate} min={0} max={10} step={0.05} unit="%" onChange={setRate} />
        <Select
          label="贷款年限"
          value={String(years)}
          options={[
            { value: "10", label: "10年" },
            { value: "20", label: "20年" },
            { value: "30", label: "30年" },
          ]}
          onChange={(v) => setYears(Number(v))}
        />
      </Section>
      <Section title="等额本息测算">
        <Stat label="每月还款" value={monthly.toFixed(2)} unit="元" />
        <Stat label="总利息" value={(interest / 10000).toFixed(2)} unit="万元" />
        <Stat label="还款总额" value={(total / 10000).toFixed(2)} unit="万元" />
      </Section>
      <Tabs>
        <TabItem label="本金与利息">
          <Chart
            type="pie"
            data={[
              { name: "本金", value: Math.round(P) },
              { name: "利息", value: Math.round(interest) },
            ]}
            x="name"
            y={["value"]}
            unit="元"
          />
        </TabItem>
        <TabItem label="逐年变化">
          <Chart type="line" data={rows} x="年份" y={["剩余本金", "累计利息"]} unit="万元" />
        </TabItem>
      </Tabs>
      <Note text="等额本息按月计息，月供不变；年限越长月供越低，但总利息越多。" tone="info" />
    </Stack>
  );
}
