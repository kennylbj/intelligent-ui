export default function App() {
  const [type, setType] = useState('年假');
  const [days, setDays] = useState(1);
  const [reason, setReason] = useState('');
  const options = [
    { value: '年假', label: '年假' },
    { value: '事假', label: '事假' },
    { value: '病假', label: '病假' },
  ];
  const draft = `请帮我起草一份${type}请假条：请假 ${days} 天，事由：${reason || '（暂未填写）'}。`;
  return (
    <Stack>
      <Section title="请假申请">
        <Select label="请假类型" value={type} options={options} onChange={setType} />
        <NumberInput label="请假天数" value={days} onChange={setDays} min={0.5} max={30} step={0.5} unit="天" />
        <TextInput label="请假事由" value={reason} placeholder="例如：家中有事需要处理" onChange={setReason} />
      </Section>
      <Note text={`当前填写：${type}，共 ${days} 天`} tone="info" />
      <Button label="起草请假条" primary onClick={() => ask(draft)} />
    </Stack>
  );
}
