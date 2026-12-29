export default function App() {
  const budget = 1000000;
  const [training, setTraining] = useState(300000);
  const [equipment, setEquipment] = useState(400000);
  const [travel, setTravel] = useState(200000);

  const spent = training + equipment + travel;
  const left = budget - spent;
  const over = left < 0;
  const fmt = (n) => "$" + Math.abs(n).toLocaleString("en-US");

  return (
    <Stack>
      <Section title="Allocate the budget">
        <Slider label="Training" value={training} onChange={setTraining} min={0} max={budget} step={10000} unit="USD" />
        <Slider label="Equipment" value={equipment} onChange={setEquipment} min={0} max={budget} step={10000} unit="USD" />
        <Slider label="Travel" value={travel} onChange={setTravel} min={0} max={budget} step={10000} unit="USD" />
      </Section>

      <Progress
        label="Budget used"
        value={Math.min(spent, budget)}
        max={budget}
        unit="USD"
        tone={over ? "danger" : "success"}
      />

      <Stack row>
        <Stat label="Budget" value={fmt(budget)} />
        <Stat label="Allocated" value={fmt(spent)} />
        <Stat
          label={over ? "Over budget" : "Left to allocate"}
          value={fmt(left)}
          tone={over ? "danger" : undefined}
        />
      </Stack>

      {over ? (
        <Note tone="error" text={`You are ${fmt(left)} over the $1,000,000 budget. Reduce one of the lines.`} />
      ) : (
        <Note tone="success" text={`${fmt(left)} still available for other priorities.`} />
      )}
    </Stack>
  );
}
