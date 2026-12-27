export default function App() {
  const [step, setStep] = useState(0);
  const [company, setCompany] = useState('');
  const [amount, setAmount] = useState(500);
  const [method, setMethod] = useState('');
  const [error, setError] = useState('');

  const methods = [
    { value: '', label: '请选择担保方式' },
    { value: '信用', label: '信用' },
    { value: '保证', label: '保证' },
    { value: '抵押', label: '抵押' },
  ];

  const steps = [
    { title: '企业信息', description: '企业名称与申请金额' },
    { title: '担保方式', description: '信用 / 保证 / 抵押' },
    { title: '汇总确认', description: '核对并起草提纲' },
  ];

  const rows = [
    { item: '企业名称', value: company.trim() },
    { item: '申请金额', value: amount + ' 万元' },
    { item: '担保方式', value: method },
  ];

  const goNext = () => {
    if (step === 0) {
      if (!company.trim()) return setError('请填写企业名称');
      if (!(amount > 0)) return setError('申请金额需大于 0 万元');
    }
    if (step === 1 && !method) {
      return setError('请选择担保方式');
    }
    setError('');
    setStep(step + 1);
  };

  const goBack = () => {
    setError('');
    setStep(step - 1);
  };

  const draft = () => {
    ask(
      '请为「' + company.trim() + '」的 ' + amount +
      ' 万元贷款（担保方式：' + method + '）起草一份贷前调查提纲'
    );
  };

  return (
    <Stack>
      <Section title="贷前调查向导">
        <Steps items={steps} current={step} />
      </Section>

      {step === 0 && (
        <Section title="第一步：企业信息">
          <TextInput
            label="企业名称"
            value={company}
            placeholder="请输入企业全称"
            onChange={(v) => { setCompany(v); setError(''); }}
          />
          <NumberInput
            label="申请金额"
            value={amount}
            min={1}
            step={10}
            unit="万元"
            onChange={(v) => { setAmount(v); setError(''); }}
          />
        </Section>
      )}

      {step === 1 && (
        <Section title="第二步：担保方式">
          <Select
            label="担保方式"
            value={method}
            options={methods}
            onChange={(v) => { setMethod(v); setError(''); }}
          />
          <Text content="请根据实际风险缓释安排选择担保方式。" muted />
        </Section>
      )}

      {step === 2 && (
        <Section title="第三步：汇总确认">
          <Stat label="申请金额" value={amount} unit="万元" />
          <Table
            columns={[
              { key: 'item', title: '项目' },
              { key: 'value', title: '内容' },
            ]}
            rows={rows}
          />
          <Note text="信息已确认，可点击下方按钮起草调查提纲。" tone="success" />
        </Section>
      )}

      {error && <Note text={error} tone="warning" />}

      <Stack direction="row">
        {step > 0 && <Button label="上一步" onClick={goBack} />}
        {step < 2 && <Button label="下一步" onClick={goNext} primary />}
        {step === 2 && <Button label="起草调查提纲" onClick={draft} primary />}
      </Stack>
    </Stack>
  );
}
