export default function App() {
  const TOTAL = 1000;
  const [train, setTrain] = useState(300);
  const [equip, setEquip] = useState(400);
  const [trip, setTrip] = useState(200);

  const used = train + equip + trip;
  const rest = TOTAL - used;
  const rows = [
    { name: '培训', amount: train },
    { name: '设备', amount: equip },
    { name: '差旅', amount: trip },
  ];

  return (
    <Stack>
      <Section title="预算分配（万元）">
        <Slider label="培训" value={train} onChange={setTrain} min={0} max={TOTAL} step={10} unit="万元" />
        <Slider label="设备" value={equip} onChange={setEquip} min={0} max={TOTAL} step={10} unit="万元" />
        <Slider label="差旅" value={trip} onChange={setTrip} min={0} max={TOTAL} step={10} unit="万元" />
      </Section>

      <Section title="汇总">
        <Stack row>
          <Stat label="总预算" value={TOTAL} unit="万元" />
          <Stat label="已分配" value={used} unit="万元" />
          <Stat
            label="剩余"
            value={rest}
            unit="万元"
            tone={rest < 0 ? 'danger' : rest === 0 ? 'warning' : 'success'}
          />
        </Stack>
        {rest < 0
          ? <Note text={`已超出预算 ${-rest} 万元，请调低各项金额`} tone="error" />
          : rest === 0
          ? <Note text="预算已全部分配完" tone="info" />
          : <Note text={`还有 ${rest} 万元未分配`} tone="success" />}
      </Section>

      <Chart type="bar" data={rows} x="name" y={['amount']} unit="万元" />
    </Stack>
  );
}
