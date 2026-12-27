export default function App() {
  const [train, setTrain] = useState(300);
  const [equip, setEquip] = useState(400);
  const [travel, setTravel] = useState(200);
  const total = 1000;
  const used = train + equip + travel;
  const left = total - used;
  const rows = [
    { name: '培训', amount: train },
    { name: '设备', amount: equip },
    { name: '差旅', amount: travel },
  ];
  return (
    <Stack>
      <Section title="预算分配（万元）">
        <Slider label="培训" value={train} onChange={setTrain} min={0} max={1000} step={10} unit="万元" />
        <Slider label="设备" value={equip} onChange={setEquip} min={0} max={1000} step={10} unit="万元" />
        <Slider label="差旅" value={travel} onChange={setTravel} min={0} max={1000} step={10} unit="万元" />
      </Section>
      <Stack direction="row">
        <Stat label="已分配" value={used} unit="万元" />
        <Stat label="预算总额" value={total} unit="万元" />
        <Stat
          label="剩余"
          value={left}
          unit="万元"
          tone={left < 0 ? 'danger' : left === 0 ? 'success' : 'warning'}
        />
      </Stack>
      {left < 0 && <Note text={`已超出预算 ${-left} 万元，请调减。`} tone="error" />}
      {left > 0 && <Note text={`还有 ${left} 万元未分配。`} tone="info" />}
      <Chart type="pie" data={rows} x="name" y={['amount']} unit="万元" />
    </Stack>
  );
}
