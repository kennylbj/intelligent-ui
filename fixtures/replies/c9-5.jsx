export default function App() {
  const [bad, setBad] = useState(12);
  const [sales, setSales] = useState(1500);
  const ratio = sales > 0 ? (bad / sales) * 100 : 0;
  const warn = ratio > 1.5;
  return (
    <Stack>
      <Section title="输入">
        <NumberInput label="退货金额" value={bad} onChange={setBad} min={0} max={500} step={0.1} unit="亿元" />
        <Slider label="退货金额" value={bad} onChange={setBad} min={0} max={150} step={0.1} unit="亿元" />
        <NumberInput label="销售金额" value={sales} onChange={setSales} min={1} max={10000} step={10} unit="亿元" />
        <Slider label="销售金额" value={sales} onChange={setSales} min={100} max={5000} step={10} unit="亿元" />
      </Section>
      <Section title="结果">
        <Stat label="退货率" value={ratio.toFixed(2) + "%"} unit="" tone={warn ? "danger" : "success"} />
        <Text content={`计算式：${bad} ÷ ${sales} × 100% = ${ratio.toFixed(2)}%`} muted />
        {warn
          ? <Note tone="error" text={`预警：退货率为 ${ratio.toFixed(2)}%，已超过 1.5% 的警戒线，超出 ${(ratio - 1.5).toFixed(2)} 个百分点，请关注商品质量并制定压降措施。`} />
          : <Note tone="success" text={`未触发预警：退货率 ${ratio.toFixed(2)}%，低于 1.5% 的警戒线，尚可承受 ${(sales * 0.015 - bad).toFixed(2)} 亿元退货。`} />}
      </Section>
    </Stack>
  );
}
