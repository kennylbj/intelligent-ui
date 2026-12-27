export default function App() {
  const [type, setType] = useState('年假');
  const [days, setDays] = useState(1);
  const [reason, setReason] = useState('');

  const options = [
    { value: '年假', label: '年假' },
    { value: '事假', label: '事假' },
    { value: '病假', label: '病假' },
  ];

  const filled = reason.trim().length > 0;

  function draft() {
    const reasonText = filled ? reason.trim() : '（事由未填，请先问我）';
    ask(`请帮我起草一份${type}请假条：请假 ${days} 天，事由：${reasonText}。请用正式书面格式，留出申请人、日期等填写位置。`);
  }

  return (
    <Stack>
      <Section title="请假申请表">
        <Select label="请假类型" value={type} options={options} onChange={setType} />
        <NumberInput label="请假天数" value={days} onChange={setDays} min={0.5} max={30} step={0.5} unit="天" />
        <TextInput label="事由" value={reason} placeholder="如：家中老人住院，需陪护" onChange={setReason} />
      </Section>
      <Note
        tone={filled ? 'success' : 'warning'}
        text={filled ? `已选 ${type}，${days} 天，可以起草。` : '请先填写事由，再点按钮起草。'}
      />
      <Button label="起草请假条" primary onClick={draft} />
    </Stack>
  );
}
