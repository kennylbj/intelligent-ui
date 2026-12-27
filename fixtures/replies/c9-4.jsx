export default function App() {
  const [bad, setBad] = useState(12);
  const [total, setTotal] = useState(1500);
  const rate = total > 0 ? (bad / total) * 100 : 0;
  const warn = rate > 1.5;

  return (
    <Stack>
      <Section title="不良贷款率计算">
        <Slider label="不良贷款余额" value={bad} onChange={setBad} min={0} max={100} step={0.5} unit="亿元" />
        <Slider label="各项贷款余额" value={total} onChange={setTotal} min={100} max={3000} step={10} unit="亿元" />
        <Stack row>
          <Stat label="不良贷款率" value={rate.toFixed(2)} unit="%" tone={warn ? "danger" : "success"} />
          <Stat label="预警线" value="1.5" unit="%" />
          <Stat label="距预警线" value={(1.5 - rate).toFixed(2)} unit="个百分点" tone={warn ? "danger" : "default"} />
        </Stack>
        {warn ? (
          <Note tone="error" text={`预警：不良贷款率为 ${rate.toFixed(2)}%，已超过 1.5% 的预警线，超出 ${(rate - 1.5).toFixed(2)} 个百分点，请注意资产质量。`} />
        ) : (
          <Note tone="success" text={`当前不良贷款率 ${rate.toFixed(2)}%，处于 1.5% 预警线以内。`} />
        )}
      </Section>
    </Stack>
  );
}
