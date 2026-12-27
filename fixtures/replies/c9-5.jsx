export default function App() {
  const [bad, setBad] = useState(12);
  const [loan, setLoan] = useState(1500);
  const ratio = loan > 0 ? (bad / loan) * 100 : 0;
  const warn = ratio > 1.5;
  return (
    <Stack>
      <Section title="输入">
        <NumberInput label="不良贷款余额" value={bad} onChange={setBad} min={0} max={500} step={0.1} unit="亿元" />
        <Slider label="不良贷款余额" value={bad} onChange={setBad} min={0} max={150} step={0.1} unit="亿元" />
        <NumberInput label="各项贷款余额" value={loan} onChange={setLoan} min={1} max={10000} step={10} unit="亿元" />
        <Slider label="各项贷款余额" value={loan} onChange={setLoan} min={100} max={5000} step={10} unit="亿元" />
      </Section>
      <Section title="结果">
        <Stat label="不良贷款率" value={ratio.toFixed(2) + "%"} unit="" tone={warn ? "danger" : "success"} />
        <Text content={`计算式：${bad} ÷ ${loan} × 100% = ${ratio.toFixed(2)}%`} muted />
        {warn
          ? <Note tone="error" text={`预警：不良贷款率为 ${ratio.toFixed(2)}%，已超过 1.5% 的警戒线，超出 ${(ratio - 1.5).toFixed(2)} 个百分点，请关注资产质量并制定压降措施。`} />
          : <Note tone="success" text={`未触发预警：不良贷款率 ${ratio.toFixed(2)}%，低于 1.5% 的警戒线，尚可承受 ${(loan * 0.015 - bad).toFixed(2)} 亿元不良贷款。`} />}
      </Section>
    </Stack>
  );
}
