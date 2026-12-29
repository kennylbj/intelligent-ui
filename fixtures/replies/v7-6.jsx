export default function App() {
  const total = 1000;
  const [training, setTraining] = useState(300);
  const [equipment, setEquipment] = useState(400);
  const [travel, setTravel] = useState(200);

  const used = training + equipment + travel;
  const remaining = total - used;

  const data = [
    { name: '培训', 金额: training },
    { name: '设备', 金额: equipment },
    { name: '差旅', 金额: travel },
    { name: '未分配', 金额: Math.max(remaining, 0) },
  ];

  return (
    <Stack>
      <Stack row>
        <Stat label="总预算" value={total} unit="万元" />
        <Stat label="已分配" value={used} unit="万元" />
        <Stat
          label="剩余"
          value={remaining}
          unit="万元"
          tone={remaining < 0 ? 'danger' : remaining === 0 ? 'success' : undefined}
        />
      </Stack>

      <Slider label="培训" value={training} min={0} max={total} step={10} unit="万元" onChange={setTraining} />
      <Slider label="设备" value={equipment} min={0} max={total} step={10} unit="万元" onChange={setEquipment} />
      <Slider label="差旅" value={travel} min={0} max={total} step={10} unit="万元" onChange={setTravel} />

      <Progress
        label="预算使用情况"
        value={Math.min(used, total)}
        max={total}
        unit="万元"
        tone={remaining < 0 ? 'danger' : remaining === 0 ? 'success' : undefined}
      />

      {remaining < 0 && <Note text={`已超出预算 ${-remaining} 万元，请调低某项分配。`} tone="warning" />}

      <Chart type="pie" data={data} x="name" y={['金额']} unit="万元" title="预算分配构成" />
    </Stack>
  );
}
