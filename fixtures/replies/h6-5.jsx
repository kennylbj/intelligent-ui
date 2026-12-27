export default function App() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(500);
  const [guarantee, setGuarantee] = useState('信用');

  const items = [
    { title: '企业信息', description: '企业名称与申请金额' },
    { title: '担保方式', description: '信用 / 保证 / 抵押' },
    { title: '汇总确认', description: '核对信息并起草提纲' },
  ];

  const guaranteeOptions = [
    { value: '信用', label: '信用' },
    { value: '保证', label: '保证' },
    { value: '抵押', label: '抵押' },
  ];

  const canNext = step === 0 ? name.trim() !== '' : true;
  const outline = `请根据以下信息起草一份贷前调查提纲：企业名称「${name.trim()}」，申请金额 ${amount} 万元，担保方式为${guarantee}。提纲需包含企业基本情况、经营与财务状况、还款能力分析、担保措施、风险点及调查结论等部分。`;

  const rows = [
    { item: '企业名称', value: name.trim() || '（未填写）' },
    { item: '申请金额', value: `${amount} 万元` },
    { item: '担保方式', value: guarantee },
  ];

  return (
    <Stack>
      <Steps items={items} current={step} />

      {step === 0 && (
        <Section title="第一步：填写企业信息">
          <TextInput label="企业名称" value={name} placeholder="请输入企业全称" onChange={setName} />
          <NumberInput label="申请金额" value={amount} min={0} step={10} unit="万元" onChange={setAmount} />
          {name.trim() === '' && <Note text="请先填写企业名称，再进入下一步。" tone="warning" />}
        </Section>
      )}

      {step === 1 && (
        <Section title="第二步：选择担保方式">
          <Select label="担保方式" value={guarantee} options={guaranteeOptions} onChange={setGuarantee} />
        </Section>
      )}

      {step === 2 && (
        <Section title="第三步：汇总确认">
          <Table rows={rows} columns={[{ key: 'item', title: '项目' }, { key: 'value', title: '内容' }]} />
          <Stat label="申请金额合计" value={amount} unit="万元" />
          <Button label="起草调查提纲" primary onClick={() => ask(outline)} />
        </Section>
      )}

      <Stack direction="row">
        <Button label="上一步" onClick={() => setStep(step - 1)} />
        {step < 2 && <Button label="下一步" primary onClick={() => canNext && setStep(step + 1)} />}
      </Stack>
    </Stack>
  );
}
