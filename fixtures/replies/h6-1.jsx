export default function App() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(100);
  const [guarantee, setGuarantee] = useState('信用');

  const points = {
    '信用': '重点核查企业征信记录、历史履约情况、上下游结算与现金流，确认无不良欠息',
    '保证': '重点核查保证人资质、净资产、代偿能力及关联担保情况',
    '抵押': '重点核查抵押物权属、抵押率与评估价值、变现能力与处置难度'
  };

  const draft = `请为「${name || '（未填写企业名称）'}」起草贷前调查提纲：\n`
    + `申请金额 ${amount} 万元，担保方式：${guarantee}。\n`
    + `${points[guarantee]}。\n`
    + '提纲请按企业基本情况、经营与财务、融资与负债、担保情况、风险提示、调查结论六部分列出。';

  const steps = [
    { title: '基本信息', description: '企业名称与申请金额' },
    { title: '担保方式', description: '信用、保证、抵押' },
    { title: '汇总确认', description: '核对并起草提纲' }
  ];

  return (
    <Stack>
      <Steps items={steps} current={step} />

      <Section title={steps[step].title}>
        {step === 0 && (
          <Stack>
            <TextInput label="企业名称" value={name} placeholder="如：某某科技有限公司" onChange={setName} />
            <NumberInput label="申请金额" value={amount} min={1} step={10} unit="万元" onChange={setAmount} />
            {!name.trim() && <Note tone="warning" text="企业名称尚未填写，可先填写后再进入下一步。" />}
          </Stack>
        )}

        {step === 1 && (
          <Stack>
            <Select
              label="担保方式"
              value={guarantee}
              onChange={setGuarantee}
              options={[
                { value: '信用', label: '信用' },
                { value: '保证', label: '保证' },
                { value: '抵押', label: '抵押' }
              ]}
            />
            <Text content={points[guarantee]} />
          </Stack>
        )}

        {step === 2 && (
          <Stack>
            <Stat label="申请金额" value={amount} unit="万元" />
            <Text content={`企业名称：${name || '（未填写）'}`} />
            <Text content={`担保方式：${guarantee}`} />
            <Text content={points[guarantee]} muted />
            <Button label="起草调查提纲" primary onClick={() => ask(draft)} />
          </Stack>
        )}
      </Section>

      <Stack direction="row">
        {step > 0 && <Button label="上一步" onClick={() => setStep(step - 1)} />}
        {step < 2 && <Button label="下一步" primary onClick={() => setStep(step + 1)} />}
      </Stack>
    </Stack>
  );
}
