export default function App() {
  const [ret, setRet] = useState(12);
  const [total, setTotal] = useState(1500);
  const rate = total > 0 ? (ret / total) * 100 : 0;
  const threshold = 1.5;
  const over = rate > threshold;

  return (
    <Stack>
      <Section title="销售数据">
        <NumberInput label="退货金额" value={ret} onChange={setRet} min={0} step={0.5} unit="亿元" />
        <NumberInput label="销售金额" value={total} onChange={setTotal} min={1} step={10} unit="亿元" />
      </Section>
      <Section title="计算结果">
        <Stat label="退货率" value={rate.toFixed(2)} unit="%" tone={over ? 'danger' : 'success'} />
        <Note
          text={total > 0
            ? (over
                ? `预警：退货率 ${rate.toFixed(2)}% 已超过 ${threshold}% 的警戒线，超出 ${(rate - threshold).toFixed(2)} 个百分点，建议关注商品质量并排查退货成因。`
                : `当前 ${rate.toFixed(2)}%，低于 ${threshold}% 的警戒线，距离预警线还有 ${(threshold - rate).toFixed(2)} 个百分点。`)
            : '销售金额需大于 0 才能计算'}
          tone={total > 0 ? (over ? 'error' : 'success') : 'warning'}
        />
      </Section>
    </Stack>
  );
}
