export default function App() {
  const [npl, setNpl] = useState(12);
  const [total, setTotal] = useState(1500);
  const [limit, setLimit] = useState(1.5);
  const rate = total > 0 ? (npl / total) * 100 : 0;
  const over = rate > limit;
  return (
    <Stack>
      <Section title="输入参数">
        <NumberInput label="不良贷款余额" value={npl} onChange={setNpl} min={0} step={0.5} unit="亿元" />
        <NumberInput label="各项贷款余额" value={total} onChange={setTotal} min={0} step={10} unit="亿元" />
        <Slider label="预警阈值" value={limit} onChange={setLimit} min={0.5} max={5} step={0.1} unit="%" />
      </Section>
      <Section title="计算结果">
        <Stat label="不良贷款率" value={rate.toFixed(2)} unit="%" tone={over ? "danger" : "success"} />
        {over ? (
          <Note tone="warning" text={`预警：不良贷款率 ${rate.toFixed(2)}% 已超过阈值 ${limit.toFixed(1)}%，超限 ${(rate - limit).toFixed(2)} 个百分点`} />
        ) : (
          <Note tone="info" text={`当前不良贷款率 ${rate.toFixed(2)}%，未超过阈值 ${limit.toFixed(1)}%`} />
        )}
        {total <= 0 && <Note tone="error" text="各项贷款余额需大于 0" />}
      </Section>
    </Stack>
  );
}
