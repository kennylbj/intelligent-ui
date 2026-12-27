export default function App() {
  const [amount, setAmount] = useState(1000);
  const [rate, setRate] = useState(7.12);
  return (
    <Stack>
      <Section title="换算参数">
        <NumberInput label="金额" value={amount} onChange={setAmount} min={0} step={100} unit="美元" />
        <NumberInput label="汇率" value={rate} onChange={setRate} min={0} step={0.01} unit="人民币/美元" />
      </Section>
      <Section title="换算结果">
        <Stat label="折合人民币" value={(amount * rate).toFixed(2)} unit="元" />
        <Text content={`${amount} 美元 × ${rate} = ${(amount * rate).toFixed(2)} 元人民币`} muted />
      </Section>
    </Stack>
  );
}
