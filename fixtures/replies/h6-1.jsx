export default function App() {
  const [step, setStep] = useState(0);
  const [company, setCompany] = useState('');
  const [amount, setAmount] = useState(50);
  const [pay, setPay] = useState('预付');
  const [err, setErr] = useState('');

  const steps = [
    { title: '客户信息', description: '企业名称与合同金额' },
    { title: '付款方式', description: '选择结算方式' },
    { title: '汇总确认', description: '核对并起草提纲' }
  ];

  const payOptions = [
    { value: '预付', label: '预付' },
    { value: '分期', label: '分期' },
    { value: '到付', label: '到付' }
  ];

  const next = () => {
    if (step === 0) {
      if (company.trim() === '') { setErr('请填写企业名称'); return; }
      if (amount <= 0) { setErr('合同金额需大于 0'); return; }
    }
    setErr('');
    setStep(step + 1);
  };

  const prev = () => { setErr(''); setStep(step - 1); };

  return (
    <Stack>
      <Steps items={steps} current={step} />

      {step === 0 && (
        <Section title="第一步：客户信息">
          <TextInput label="企业名称" value={company} placeholder="例如：华东精密机械有限公司" onChange={setCompany} />
          <NumberInput label="合同金额" value={amount} min={0} step={10} unit="万元" onChange={setAmount} />
        </Section>
      )}

      {step === 1 && (
        <Section title="第二步：付款方式">
          <Select label="付款方式" value={pay} options={payOptions} onChange={setPay} />
          <Text content={`当前选择：${pay}`} muted />
        </Section>
      )}

      {step === 2 && (
        <Section title="第三步：汇总">
          <Stat label="企业名称" value={company} />
          <Stat label="合同金额" value={amount} unit="万元" />
          <Stat label="付款方式" value={pay} />
          <Note
            tone="info"
            text={`拜访对象：${company}；合同金额 ${amount} 万元；付款方式 ${pay}。`}
          />
        </Section>
      )}

      {err !== '' && <Note tone="error" text={err} />}

      <Stack row>
        {step > 0 && <Button label="上一步" onClick={prev} />}
        {step < 2 && <Button label="下一步" primary onClick={next} />}
        {step === 2 && (
          <Button
            label="起草拜访提纲"
            primary
            onClick={() => ask(`请为 ${company} 起草一份客户拜访提纲，合同金额 ${amount} 万元，付款方式为${pay}。`)}
          />
        )}
      </Stack>
    </Stack>
  );
}
