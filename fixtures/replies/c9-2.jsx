export default function App() {
  const [bad, setBad] = useState(12);
  const [total, setTotal] = useState(1500);
  const ratio = total > 0 ? (bad / total) * 100 : 0;
  const limit = total * 0.015;
  const over = ratio > 1.5;
  const gap = 1.5 - ratio;
  return (
    <Stack>
      <Section title="输入">
        <NumberInput label="退货金额" value={bad} onChange={setBad} min={0} max={500} step={0.1} unit="亿元" />
        <NumberInput label="销售金额" value={total} onChange={setTotal} min={100} max={10000} step={50} unit="亿元" />
      </Section>
      <Section title="结果">
        <Stat label="退货率" value={`${ratio.toFixed(2)}%`} tone={over ? "danger" : "success"} />
        <Stat label="预警线（1.5%）对应退货金额上限" value={limit.toFixed(2)} unit="亿元" />
        <Stat label={over ? "超出预警线" : "距预警线空间"} value={`${Math.abs(gap).toFixed(2)}`} unit="个百分点" tone={over ? "danger" : "success"} />
      </Section>
      {over ? (
        <Note tone="error" text={`预警：退货率 ${ratio.toFixed(2)}% 已超过 1.5% 的监管参考线，超出 ${gap < 0 ? Math.abs(gap).toFixed(2) : 0} 个百分点；退货金额需压降至 ${limit.toFixed(2)} 亿元以内才能回到线下。`} />
      ) : (
        <Note tone="success" text={`当前 ${ratio.toFixed(2)}%，未触发预警；退货金额再增加超过 ${Math.max(limit - bad, 0).toFixed(2)} 亿元将越过 1.5%。`} />
      )}
      <Text muted content="退货率 = 退货金额 ÷ 销售金额 × 100%，为简化演示按此口径计算。" />
    </Stack>
  );
}
