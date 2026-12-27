export default function App() {
  const TOTAL = 1000;
  const [training, setTraining] = useState(300);
  const [equipment, setEquipment] = useState(400);
  const [travel, setTravel] = useState(200);
  const used = training + equipment + travel;
  const left = TOTAL - used;
  const pie = [
    { name: '培训', value: training },
    { name: '设备', value: equipment },
    { name: '差旅', value: travel },
  ];
  return (
    <Stack>
      <Section title="预算分配（总额 1000 万元）">
        <Slider label="培训" value={training} onChange={setTraining} min={0} max={TOTAL} step={10} unit="万元" />
        <Slider label="设备" value={equipment} onChange={setEquipment} min={0} max={TOTAL} step={10} unit="万元" />
        <Slider label="差旅" value={travel} onChange={setTravel} min={0} max={TOTAL} step={10} unit="万元" />
        <Stack row>
          <Stat label="已分配" value={used} unit="万元" />
          <Stat label="剩余" value={left} unit="万元" tone={left < 0 ? 'danger' : 'success'} />
        </Stack>
        {left < 0
          ? <Note text={`已超出预算 ${-left} 万元，请下调滑块。`} tone="error" />
          : left === 0
            ? <Note text="预算刚好分完，剩余 0 万元。" tone="success" />
            : <Note text={`还剩 ${left} 万元未分配。`} tone="info" />}
        <Button label="恢复默认（300 / 400 / 200）" onClick={() => { setTraining(300); setEquipment(400); setTravel(200); }} />
      </Section>
      <Chart type="pie" data={pie} x="name" y={['value']} unit="万元" />
    </Stack>
  );
}
