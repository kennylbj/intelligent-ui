export default function App() {
  const [usd, setUsd] = useState(1000);
  const [rate, setRate] = useState(7.12);
  const cny = usd * rate;
  return (
    <Stack>
      <Section title="换算参数">
        <NumberInput label="美元金额" value={usd} onChange={setUsd} min={0} unit="美元" />
        <NumberInput label="汇率（1 美元兑人民币）" value={rate} onChange={setRate} min={0} step={0.01} />
      </Section>
      <Section title="换算结果">
        <Stat label="折合人民币" value={cny.toFixed(2)} unit="元" tone="success" />
        <Stat label="反向：1 美元" value={(rate).toFixed(4)} unit="元" />
        <Text content={`${usd} 美元 × ${rate} = ${cny.toFixed(2)} 元人民币`} muted />
      </Section>
      <Note text="汇率按你填写的数值直接相乘，不含银行牌价买卖价差和手续费；实际结汇以银行当日现汇/现钞价为准。" tone="info" />
    </Stack>
  );
}
