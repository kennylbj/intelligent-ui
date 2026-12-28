export default function App() {
  const [training, setTraining] = useState(300000);
  const [equipment, setEquipment] = useState(400000);
  const [travel, setTravel] = useState(200000);
  const budget = 1000000;
  const allocated = training + equipment + travel;
  const remaining = budget - allocated;
  const fmt = (n) => n.toLocaleString('en-US');

  return (
    <Stack>
      <Section title="Budget allocation">
        <Slider label="Training" value={training} min={0} max={budget} step={10000} unit="USD" onChange={setTraining} />
        <Slider label="Equipment" value={equipment} min={0} max={budget} step={10000} unit="USD" onChange={setEquipment} />
        <Slider label="Travel" value={travel} min={0} max={budget} step={10000} unit="USD" onChange={setTravel} />
      </Section>
      <Section title="Summary">
        <Stat label="Total budget" value={fmt(budget)} unit="USD" />
        <Stat label="Allocated" value={fmt(allocated)} unit="USD" />
        <Stat label="Remaining" value={fmt(remaining)} unit="USD" tone={remaining < 0 ? 'danger' : 'success'} />
      </Section>
      {remaining < 0 ? (
        <Note tone="error" text={`Over budget by ${fmt(Math.abs(remaining))} USD.`} />
      ) : (
        <Note tone="info" text={`${fmt(remaining)} USD of the budget is still unassigned.`} />
      )}
    </Stack>
  );
}
