export default function App() {
  const [type, setType] = useState('年假');
  const [days, setDays] = useState(3);
  const [reason, setReason] = useState('');
  const draft = () => ask(`请帮我起草一张请假条：请假类型为${type}，共 ${days} 天，请假事由：${reason || '（未填写）'}。`);
  return (
    <Stack>
      <Section title="请假申请表">
        <Select label="请假类型" value={type} options={[{ value: '年假', label: '年假' }, { value: '事假', label: '事假' }, { value: '病假', label: '病假' }]} onChange={setType} />
        <NumberInput label="天数" value={days} min={1} max={30} step={0.5} unit="天" onChange={setDays} />
        <TextInput label="事由" value={reason} placeholder="请填写请假事由" onChange={setReason} />
        <Button label="起草请假条" primary onClick={draft} />
      </Section>
    </Stack>
  );
}
