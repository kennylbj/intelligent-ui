export default function App() {
  const [training, setTraining] = useState(300000);
  const [equipment, setEquipment] = useState(400000);
  const [travel, setTravel] = useState(200000);
  const budget = 1000000;
  const allocated = training + equipment + travel;
  const left = budget - allocated;

  return (
    <Stack>
      <Section title="Budget split">
        <Slider label="Training" value={training} onChange={setTraining} min={0} max={budget} step={10000} unit="USD" />
        <Slider label="Equipment" value={equipment} onChange={setEquipment} min={0} max={budget} step={10000} unit="USD" />
        <Slider label="Travel" value={travel} onChange={setTravel} min={0} max={budget} step={10000} unit="USD" />
      </Section>
      <Section title="Summary">
        <Stat label="Allocated" value={allocated} unit="USD" />
        <Stat
          label={left >= 0 ? "Left to allocate" : "Over budget by"}
          value={Math.abs(left)}
          unit="USD"
          tone={left >= 0 ? "success" : "danger"}
        />
      </Section>
      {left < 0 && <Note tone="error" text="Allocations exceed the $1,000,000 budget. Reduce one or more sliders." />}
    </Stack>
  );
}
