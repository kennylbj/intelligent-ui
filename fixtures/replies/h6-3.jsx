export default function App() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(500);
  const [guarantee, setGuarantee] = useState('信用');

  const steps = [
    { title: '企业信息', description: '填写企业名称与申请金额' },
    { title: '担保方式', description: '选择信用、保证或抵押' },
    { title: '汇总确认', description: '核对信息并起草调查提纲' },
  ];

  const guaranteeOptions = [
    { value: '信用', label: '信用' },
    { value: '保证', label: '保证' },
    { value: '抵押', label: '抵押' },
  ];

  const guaranteeHint = {
    信用: '信用方式：重点核查企业经营现金流与第一还款来源，需收集近两年财务报表及银行流水。',
    保证: '保证方式：除借款人资料外，还需收集保证人主体资料、资产负债情况及担保能力证明。',
    抵押: '抵押方式：除借款人资料外，还需落实抵押物权属证明、估值依据及抵押登记安排。',
  };

  const nameError = name.trim() === '';
  const amountValid = Number.isFinite(amount) && amount > 0;
  const canNext = step !== 0 || (!nameError && amountValid);

  const next = () => {
    if (!canNext) return;
    if (step < steps.length - 1) setStep(step + 1);
  };

  const summaryRows = [
    { item: '企业名称', value: name.trim() || '（未填写）' },
    { item: '申请金额', value: `${amount} 万元` },
    { item: '担保方式', value: guarantee },
  ];

  return (
    <Stack>
      <Steps current={step} items={steps} />

      {step === 0 && (
        <Section title="第一步：企业信息">
          <TextInput label="企业名称" value={name} placeholder="如：某某科技有限公司" onChange={setName} />
          <Slider label="申请金额" value={amount} min={50} max={5000} step={50} unit="万元" onChange={setAmount} />
          <NumberInput label="申请金额" value={amount} min={1} step={50} unit="万元" onChange={setAmount} />
          {nameError && <Note text="请先填写企业名称，再进入下一步。" tone="warning" />}
          {!amountValid && <Note text="申请金额需大于 0。" tone="warning" />}
        </Section>
      )}

      {step === 1 && (
        <Section title="第二步：担保方式">
          <Select label="担保方式" value={guarantee} options={guaranteeOptions} onChange={setGuarantee} />
          <Text content={guaranteeHint[guarantee]} muted />
        </Section>
      )}

      {step === 2 && (
        <Section title="第三步：汇总确认">
          <Table
            columns={[
              { key: 'item', title: '项目' },
              { key: 'value', title: '内容' },
            ]}
            rows={summaryRows}
          />
          <Button
            label="起草调查提纲"
            primary
            onClick={() =>
              ask(
                `请根据以下贷前调查信息起草调查提纲：企业名称：${name.trim()}；申请金额：${amount}万元；担保方式：${guarantee}。`
              )
            }
          />
        </Section>
      )}

      <Stack row>
        {step > 0 && <Button label="上一步" onClick={() => setStep(step - 1)} />}
        {step < steps.length - 1 && <Button label="下一步" primary onClick={next} />}
      </Stack>
    </Stack>
  );
}
