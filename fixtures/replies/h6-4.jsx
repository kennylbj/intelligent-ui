export default function App() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(50);
  const [payment, setPayment] = useState('预付');

  const steps = [
    { title: '企业信息', description: '企业名称与合同金额' },
    { title: '付款方式', description: '预付、分期或到付' },
    { title: '汇总确认', description: '核对信息后起草提纲' },
  ];

  const valid = name.trim() !== '' && amount > 0;
  const canNext = step === 0 ? valid : true;
  const goNext = () => { if (canNext && step < 2) setStep(step + 1); };
  const goPrev = () => { if (step > 0) setStep(step - 1); };

  return (
    <Stack>
      <Steps items={steps} current={step} />

      {step === 0 && (
        <Section title="第一步：企业信息">
          <TextInput label="企业名称" value={name} placeholder="请输入客户企业全称" onChange={setName} />
          <NumberInput label="合同金额" value={amount} min={1} step={10} unit="万元" onChange={setAmount} />
          {!valid && <Note text="请填写企业名称，并将合同金额设为大于 0 的数值。" tone="warning" />}
        </Section>
      )}

      {step === 1 && (
        <Section title="第二步：付款方式">
          <Select
            label="付款方式"
            value={payment}
            options={[
              { value: '预付', label: '预付' },
              { value: '分期', label: '分期' },
              { value: '到付', label: '到付' },
            ]}
            onChange={setPayment}
          />
          <Text content={`已选：${payment}`} muted />
        </Section>
      )}

      {step === 2 && (
        <Section title="第三步：信息汇总">
          <Text content={`企业名称：${name}`} />
          <Stat label="合同金额" value={amount} unit="万元" />
          <Stack row>
            <Text content="付款方式：" />
            <Tag text={payment} color="blue" />
          </Stack>
          <Button
            label="起草拜访提纲"
            primary
            onClick={() => ask(`请为${name}起草一份客户拜访提纲，合同金额${amount}万元，付款方式为${payment}。`)}
          />
        </Section>
      )}

      <Stack row>
        <Button label="上一步" onClick={goPrev} />
        {step < 2 && <Button label="下一步" primary onClick={goNext} />}
      </Stack>
    </Stack>
  );
}
