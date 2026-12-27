export default function App() {
  const [usd, setUsd] = useState(1000);
  const [rate, setRate] = useState(7.12);
  return (
    <Stack>
      <Section title="换算参数">
        <NumberInput label="美元金额" value={usd} onChange={setUsd} min={0} step={100} unit="USD" />
        <NumberInput label="汇率" value={rate} onChange={setRate} min={0} step={0.01} unit="CNY/USD" />
      </Section>
      <Section title="换算结果">
        <Stat label="人民币金额" value={(usd * rate).toFixed(2)} unit="元" />
        <Text content={`${usd} 美元 × ${rate} = ${(usd * rate).toFixed(2)} 元人民币`} muted />
      </Section>
    </Stack>
  );
}
