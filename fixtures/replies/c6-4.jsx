export default function App() {
  const [usd, setUsd] = useState(1000);
  const [rate, setRate] = useState(7.12);
  const cny = usd * rate;
  return (
    <Stack>
      <Section title="美元 → 人民币">
        <NumberInput label="美元金额" value={usd} min={0} step={100} unit="USD" onChange={setUsd} />
        <NumberInput label="汇率（1 美元 = ? 人民币）" value={rate} min={0} step={0.01} onChange={setRate} />
        <Stat label="折合人民币" value={cny.toFixed(2)} unit="CNY" />
      </Section>
      <Text content={`${usd} 美元 × ${rate} = ${cny.toFixed(2)} 元`} muted />
    </Stack>
  );
}
