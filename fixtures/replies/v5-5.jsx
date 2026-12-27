export default function App() {
  const [type, setType] = useState('年假');
  const [days, setDays] = useState(1);
  const [reason, setReason] = useState('');
  const today = '2026年12月26日';
  const text = `请帮我起草一份请假条：本人因${reason || '（事由待补充）'}，申请休${type} ${days} 天，请予批准。`;
  return (
    <Stack>
      <Section title="请假申请">
        <Select label="请假类型" value={type} onChange={setType} options={[
          { value: '年假', label: '年假' },
          { value: '事假', label: '事假' },
          { value: '病假', label: '病假' },
        ]} />
        <NumberInput label="请假天数" value={days} onChange={setDays} min={0.5} max={30} step={0.5} unit="天" />
        <TextInput label="事由" value={reason} onChange={setReason} placeholder="例如：家中有事需回老家处理" />
        <Stat label="合计" value={`${type} ${days} 天`} />
      </Section>
      <Note tone={reason ? 'success' : 'warning'} text={reason ? '信息已填完整，可以起草请假条。' : '请先填写事由。'} />
      <Button label="起草请假条" primary onClick={() => ask(text)} />
    </Stack>
  );
}
