export default function App() {
  const [step, setStep] = useState(0);
  const [company, setCompany] = useState('');
  const [amount, setAmount] = useState(50);
  const [payment, setPayment] = useState('预付');

  const steps = [
    { title: '企业信息', description: '企业名称与合同金额' },
    { title: '付款方式', description: '预付 / 分期 / 到付' },
    { title: '汇总确认', description: '核对并起草提纲' },
  ];
  const paymentOptions = [
    { value: '预付', label: '预付' },
    { value: '分期', label: '分期' },
    { value: '到付', label: '到付' },
  ];

  const canNext = step === 0 ? company.trim().length > 0 && amount > 0 : true;

  const rows = [
    { item: '企业名称', value: company || '（未填写）' },
    { item: '合同金额', value: `${amount} 万元` },
    { item: '付款方式', value: payment },
  ];

  return (
    <Stack>
      <Steps items={steps} current={step} />

      {step === 0 && (
        <Section title="第一步：企业信息">
          <TextInput label="企业名称" value={company} placeholder="例如：华东智能制造有限公司" onChange={setCompany} />
          <NumberInput label="合同金额" value={amount} min={0} step={1} unit="万元" onChange={setAmount} />
          {!canNext && <Note text="请填写企业名称，并确保合同金额大于 0。" tone="warning" />}
        </Section>
      )}

      {step === 1 && (
        <Section title="第二步：付款方式">
          <Select label="付款方式" value={payment} options={paymentOptions} onChange={setPayment} />
          <Note text={`当前选择：${payment}`} tone="info" />
        </Section>
      )}

      {step === 2 && (
        <Section title="第三步：汇总确认">
          <Table columns={[{ key: 'item', title: '项目' }, { key: 'value', title: '内容' }]} rows={rows} />
          <Stat label="合同金额" value={amount} unit="万元" />
          <Button
            label="起草拜访提纲"
            primary
            onClick={() =>
              ask(
                `请为「${company}」起草一份客户拜访提纲。合同金额 ${amount} 万元，付款方式为${payment}。请包含客户背景了解、需求确认要点、方案介绍重点、付款条款沟通要点和后续跟进计划。`
              )
            }
          />
        </Section>
      )}

      <Stack row>
        <Button label="上一步" onClick={() => setStep(step - 1)} />
        <Button label="下一步" primary onClick={() => setStep(step + 1)} />
      </Stack>
    </Stack>
  );
}
