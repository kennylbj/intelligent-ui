export default function App() {
  const [type, setType] = useState('年假');
  const [days, setDays] = useState(1);
  const [reason, setReason] = useState('');
  const ready = days > 0 && reason.trim().length > 0;
  return (
    <Stack>
      <Section title="请假申请表">
        <Select
          label="请假类型"
          value={type}
          onChange={setType}
          options={[
            { value: '年假', label: '年假' },
            { value: '事假', label: '事假' },
            { value: '病假', label: '病假' },
          ]}
        />
        <NumberInput label="天数" value={days} onChange={setDays} min={0.5} max={90} step={0.5} unit="天" />
        <TextInput label="事由" value={reason} placeholder="例如：家中有事需回老家处理" onChange={setReason} />
      </Section>
      <Stat label="申请天数" value={days} unit="天" />
      {type === '病假' && <Note text="病假通常需附医院证明，起草时会一并写明。" tone="info" />}
      {!ready && <Note text="请先填写天数并说明事由，再点击起草。" tone="warning" />}
      <Button
        label="起草请假条"
        primary
        onClick={() => {
          if (ready) ask(`请帮我起草一份请假条：请假类型为${type}，共 ${days} 天，事由：${reason.trim()}。`);
        }}
      />
    </Stack>
  );
}
