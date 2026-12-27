export default function App() {
  const [training, setTraining] = useState(300);
  const [equipment, setEquipment] = useState(400);
  const [travel, setTravel] = useState(200);

  const total = 1000;
  const allocated = training + equipment + travel;
  const remaining = total - allocated;

  return (
    <Stack>
      <Section title="预算分配（单位：万元）">
        <Slider
          label="培训"
          value={training}
          min={0}
          max={total - equipment - travel}
          step={10}
          unit="万元"
          onChange={setTraining}
        />
        <Slider
          label="设备"
          value={equipment}
          min={0}
          max={total - training - travel}
          step={10}
          unit="万元"
          onChange={setEquipment}
        />
        <Slider
          label="差旅"
          value={travel}
          min={0}
          max={total - training - equipment}
          step={10}
          unit="万元"
          onChange={setTravel}
        />
        <Stack direction="row">
          <Stat label="已分配" value={allocated} unit="万元" />
          <Stat
            label="剩余预算"
            value={remaining}
            unit="万元"
            tone={remaining === 0 ? "warning" : "success"}
          />
        </Stack>
      </Section>
    </Stack>
  );
}
