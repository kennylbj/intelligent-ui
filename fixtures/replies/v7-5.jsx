export default function App() {
  const [training, setTraining] = useState(300);
  const [equipment, setEquipment] = useState(400);
  const [travel, setTravel] = useState(200);
  const total = 1000;
  const used = training + equipment + travel;
  const left = total - used;
  return (
    <Stack>
      <Section title="预算分配（万元）">
        <Slider label="培训" value={training} onChange={setTraining} min={0} max={total} step={10} unit="万元" />
        <Slider label="设备" value={equipment} onChange={setEquipment} min={0} max={total} step={10} unit="万元" />
        <Slider label="差旅" value={travel} onChange={setTravel} min={0} max={total} step={10} unit="万元" />
      </Section>
      <Stack row>
        <Stat label="预算总额" value={total} unit="万元" />
        <Stat label="已分配" value={used} unit="万元" />
        <Stat label="剩余" value={left} unit="万元" tone={left < 0 ? "danger" : left === 0 ? "success" : "warning"} />
      </Stack>
      {left > 0 && <Note text={`还有 ${left} 万元未分配。`} tone="info" />}
      {left === 0 && <Note text="刚好分完，预算已全部安排。" tone="success" />}
      {left < 0 && <Note text={`已超出预算 ${-left} 万元，请调减其中一项。`} tone="error" />}
    </Stack>
  );
}
