export default function App() {
  const [step, setStep] = useState(0);
  const [company, setCompany] = useState('');
  const [amount, setAmount] = useState(500);
  const [guarantee, setGuarantee] = useState('信用');

  const steps = [
    { title: '基本信息', description: '企业名称与申请金额' },
    { title: '担保方式', description: '信用 / 保证 / 抵押' },
    { title: '汇总确认', description: '核对信息并起草提纲' },
  ];

  const canNext = step !== 0 || company.trim().length > 0;

  const guaranteeTip = {
    信用: '信用贷款无第二还款来源，需重点核查企业信用记录、经营现金流与回款稳定性。',
    保证: '保证担保需核实保证人主体资格、代偿能力、与企业关联关系及保证意愿。',
    抵押: '抵押担保需核实抵押物权属、价值评估、变现能力及是否已设立在先权利。',
  }[guarantee];

  const rows = [
    { item: '企业名称', value: company.trim() || '（未填写）' },
    { item: '申请金额', value: `${amount} 万元` },
    { item: '担保方式', value: guarantee },
  ];

  const outline = `请为本次贷前调查起草调查提纲：企业名称${company.trim() || '（未填写）'}，申请金额 ${amount} 万元，担保方式为${guarantee}。请按企业基本情况、经营与财务状况、还款来源、担保情况、主要风险点及调查结论分节列出调查要点。`;

  return (
    <Stack>
      <Steps items={steps} current={step} />

      {step === 0 && (
        <Section title="第一步 · 基本信息">
          <TextInput label="企业名称" value={company} placeholder="请输入企业全称" onChange={setCompany} />
          <NumberInput label="申请金额" value={amount} min={1} step={10} unit="万元" onChange={setAmount} />
          {!canNext && <Note text="填写企业名称后才能进入下一步。" tone="warning" />}
        </Section>
      )}

      {step === 1 && (
        <Section title="第二步 · 担保方式">
          <Select
            label="担保方式"
            value={guarantee}
            options={[
              { value: '信用', label: '信用' },
              { value: '保证', label: '保证' },
              { value: '抵押', label: '抵押' },
            ]}
            onChange={setGuarantee}
          />
          <Note text={guaranteeTip} tone="info" />
        </Section>
      )}

      {step === 2 && (
        <Section title="第三步 · 信息汇总">
          <Table
            columns={[
              { key: 'item', title: '项目' },
              { key: 'value', title: '内容' },
            ]}
            rows={rows}
          />
          <Note text={guaranteeTip} tone="info" />
        </Section>
      )}

      <Stack direction="row">
        {step > 0 && <Button label="上一步" onClick={() => setStep(step - 1)} />}
        {step < 2 && canNext && <Button label="下一步" primary onClick={() => setStep(step + 1)} />}
        {step === 2 && <Button label="起草调查提纲" primary onClick={() => ask(outline)} />}
      </Stack>
    </Stack>
  );
}
