export default function App() {
  const [days, setDays] = useState(3);
  const [meal, setMeal] = useState(100);
  const [traffic, setTraffic] = useState(80);
  const mealTotal = days * meal;
  const trafficTotal = days * traffic;
  const total = mealTotal + trafficTotal;
  const rows = [
    { item: '伙食补助', rate: `${meal} 元/天`, days: `${days} 天`, amount: `${mealTotal} 元` },
    { item: '交通补助', rate: `${traffic} 元/天`, days: `${days} 天`, amount: `${trafficTotal} 元` },
  ];
  return (
    <Stack>
      <Section title="天数设置">
        <Slider label="出差天数" value={days} onChange={setDays} min={1} max={30} step={1} unit="天" />
      </Section>
      <Section title="每日标准">
        <NumberInput label="伙食补助" value={meal} onChange={setMeal} min={0} step={10} unit="元/天" />
        <NumberInput label="交通补助" value={traffic} onChange={setTraffic} min={0} step={10} unit="元/天" />
      </Section>
      <Section title="补助合计">
        <Stack row>
          <Stat label="伙食补助" value={mealTotal} unit="元" />
          <Stat label="交通补助" value={trafficTotal} unit="元" />
          <Stat label="合计" value={total} unit="元" tone="success" />
        </Stack>
        <Table
          columns={[
            { key: 'item', title: '项目' },
            { key: 'rate', title: '标准' },
            { key: 'days', title: '天数' },
            { key: 'amount', title: '金额' },
          ]}
          rows={rows}
        />
        <Note text={`共 ${days} 天，合计补助 ${total} 元`} tone="info" />
      </Section>
      <Button
        label="生成报销说明"
        primary
        onClick={() => ask(`请按以下标准起草差旅补助报销说明：出差 ${days} 天，伙食补助 ${meal} 元/天，交通补助 ${traffic} 元/天，合计 ${total} 元。`)}
      />
    </Stack>
  );
}
