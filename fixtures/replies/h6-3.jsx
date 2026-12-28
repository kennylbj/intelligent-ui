export default function App() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(50);
  const [payment, setPayment] = useState('预付');

  const steps = [
    { title: '企业信息' },
    { title: '付款方式' },
    { title: '确认汇总' },
  ];

  const displayName = name || '（未填写企业名称）';

  return (
    <Stack>
      <Steps items={steps} current={step} />

      {step === 0 && (
        <Section title="第一步：企业信息">
          <TextInput label="企业名称" value={name} placeholder="请输入企业全称" onChange={setName} />
          <NumberInput label="合同金额" value={amount} unit="万元" min={0} onChange={setAmount} />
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
          <Text content={`当前选择：${payment}`} muted />
        </Section>
      )}

      {step === 2 && (
        <Section title="第三步：汇总确认">
          <Text content={`企业名称：${displayName}`} />
          <Stat label="合同金额" value={amount} unit="万元" />
          <Tag text={`付款方式：${payment}`} color="blue" />
          <Button
            label="起草拜访提纲"
            primary
            onClick={() =>
              ask(`请根据以下信息起草一份客户拜访提纲：企业名称 ${displayName}，合同金额 ${amount} 万元，付款方式为${payment}。`)
            }
          />
        </Section>
      )}

      <Stack row>
        {step > 0 && <Button label="上一步" onClick={() => setStep(step - 1)} />}
        {step < 2 && <Button label="下一步" primary onClick={() => setStep(step + 1)} />}
      </Stack>
    </Stack>
  );
}
