export default function App() {
  const DATA = [
    { name: '东城', dep: 320, cost: 210, ret: 0.7 },
    { name: '西城', dep: 280, cost: 260, ret: 1.3 },
    { name: '南城', dep: 410, cost: 350, ret: 0.9 },
    { name: '北城', dep: 190, cost: 150, ret: 1.8 },
  ];
  const [sortBy, setSortBy] = useState('dep');
  const [maxRet, setMaxRet] = useState(2);

  const kept = DATA.filter((d) => d.ret <= maxRet);
  const sorted = [...kept].sort((a, b) => b[sortBy] - a[sortBy]);
  const dropped = DATA.filter((d) => d.ret > maxRet);

  const unitOf = { dep: '亿元', cost: '亿元', ret: '%' }[sortBy];
  const labelOf = { dep: '销售额', cost: '成本', ret: '退货率' }[sortBy];

  const rows = sorted.map((d) => ({
    门店: d.name,
    销售额: d.dep,
    成本: d.cost,
    退货率: d.ret,
    成本率: Math.round((d.cost / d.dep) * 1000) / 10,
  }));

  const chartData = sorted.map((d) => ({ name: d.name, value: d[sortBy] }));

  const sum = (k) => kept.reduce((s, d) => s + d[k], 0);

  return (
    <Stack>
      <Section title="筛选与排序">
        <Select
          label="排序字段（从高到低）"
          value={sortBy}
          options={[
            { value: 'dep', label: '销售额' },
            { value: 'cost', label: '成本' },
            { value: 'ret', label: '退货率' },
          ]}
          onChange={setSortBy}
        />
        <Slider
          label="退货率上限"
          value={maxRet}
          min={0}
          max={2}
          step={0.1}
          unit="%"
          onChange={setMaxRet}
        />
        {dropped.length > 0 && (
          <Note
            tone="warning"
            text={`已剔除退货率超过 ${maxRet}% 的门店：${dropped.map((d) => `${d.name}（${d.ret}%）`).join('、')}`}
          />
        )}
      </Section>

      <Section title="汇总（入选门店）">
        <Stack direction="row">
          <Stat label="入选门店" value={kept.length} unit="家" />
          <Stat label="销售额合计" value={sum('dep')} unit="亿元" />
          <Stat label="成本合计" value={sum('cost')} unit="亿元" />
        </Stack>
      </Section>

      <Section title={`按${labelOf}降序`}>
        <Chart type="bar" data={chartData} x="name" y={['value']} unit={unitOf} />
        <Table
          columns={[
            { key: '门店', title: '门店' },
            { key: '销售额', title: '销售额（亿元）' },
            { key: '成本', title: '成本（亿元）' },
            { key: '退货率', title: '退货率（%）' },
            { key: '成本率', title: '成本率（%）' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
