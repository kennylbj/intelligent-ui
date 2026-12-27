export default function App() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(500);
  const [guarantee, setGuarantee] = useState('信用');

  const guaranteeOptions = [
    { value: '信用', label: '信用（无需担保物）' },
    { value: '保证', label: '保证（第三方担保）' },
    { value: '抵押', label: '抵押（不动产/设备等）' },
  ];
  const hints = {
    '信用': '重点核查企业信用记录、经营流水与还款来源。',
    '保证': '需核查保证人资质、代偿能力与担保意愿。',
    '抵押': '需核实抵押物权属、估值及变现能力。',
  };

  const steps = [
    { title: '企业信息', description: '名称与申请金额' },
    { title: '担保方式', description: '信用 / 保证 / 抵押' },
    { title: '汇总确认', description: '核对并起草提纲' },
  ];

  const canNext = step === 0 ? name.trim().length > 0 : true;

  const rows = [
    { item: '企业名称', value: name.trim() || '—' },
    { item: '申请金额', value: `${amount} 万元` },
    { item: '担保方式', value: guarantee },
    { item: '调查重点', value: hints[guarantee] },
  ];

  const draft = () =>
    ask(`请为「${name.trim()}」起草贷前调查提纲，申请金额 ${amount} 万元，担保方式为${guarantee}，重点关注${hints[guarantee]}`);

  return (
    <Stack>
      <Steps items={steps} current={step} />

      {step === 0 && (
        <Section title="企业信息">
          <TextInput label="企业名称" value={name} placeholder="请输入企业全称" onChange={setName} />
          <NumberInput label="申请金额" value={amount} min={1} step={10} unit="万元" onChange={setAmount} />
          {name.trim() === '' && <Note text="请先填写企业名称，再进入下一步。" tone="warning" />}
        </Section>
      )}

      {step === 1 && (
        <Section title="担保方式">
          <Select label="担保方式" value={guarantee} options={guaranteeOptions} onChange={setGuarantee} />
          <Note text={hints[guarantee]} tone="info" />
        </Section>
      )}

      {step === 2 && (
        <Stack>
          <Section title="信息汇总">
            <Table columns={[{ key: 'item', title: '项目' }, { key: 'value', title: '内容' }]} rows={rows} />
          </Section>
          <Button label="起草调查提纲" primary onClick={draft} />
        </Stack>
      )}

      <Stack row>
        {step > 0 && <Button label="上一步" onClick={() => setStep(step - 1)} />}
        {step < 2 && <Button label="下一步" primary onClick={() => canNext && setStep(step + 1)} />}
      </Stack>
    </Stack>
  );
}
