export default function App() {
  const a = { name: 'A 自建机房', cost: 300, months: 12, control: '高' };
  const b = { name: 'B 云服务', cost: 120, months: 3, control: '中' };
  const save = a.cost - b.cost;
  const costRatio = Math.round((b.cost / a.cost) * 100);
  const timeSave = a.months - b.months;
  const timeRatio = Math.round((b.months / a.months) * 100);
  const data = [a, b];
  const rows = data.map(p => ({
    方案: p.name,
    投入: p.cost + ' 万元',
    周期: p.months + ' 个月',
    可控性: p.control,
  }));
  const columns = [
    { key: '方案', title: '方案' },
    { key: '投入', title: '投入' },
    { key: '周期', title: '周期' },
    { key: '可控性', title: '可控性' },
  ];
  return (
    <Stack>
      <Stack row>
        <Section title="方案 A · 自建机房">
          <Stat label="投入" value={a.cost} unit="万元" />
          <Stat label="周期" value={a.months} unit="个月" />
          <Stack row>
            <Tag text="可控性：高" color="green" />
          </Stack>
        </Section>
        <Section title="方案 B · 云服务">
          <Stat label="投入" value={b.cost} unit="万元" />
          <Stat label="周期" value={b.months} unit="个月" />
          <Stack row>
            <Tag text="可控性：中" color="orange" />
          </Stack>
        </Section>
      </Stack>

      <Section title="投入与周期对照">
        <Chart type="bar" data={data} x="name" y={['cost']} unit="万元" />
        <Chart type="bar" data={data} x="name" y={['months']} unit="个月" />
      </Section>

      <Section title="明细表">
        <Table columns={columns} rows={rows} />
      </Section>

      <Note
        tone="info"
        text={`方案 B 比方案 A 少投入 ${save} 万元（为 A 的 ${costRatio}%），周期缩短 ${timeSave} 个月（为 A 的 ${timeRatio}%），可控性由“高”降为“中”。`}
      />
    </Stack>
  );
}
