export default function App() {
  const DATA = [
    { name: '东城', dep: 320, loan: 210, npl: 0.7 },
    { name: '西城', dep: 280, loan: 260, npl: 1.3 },
    { name: '南城', dep: 410, loan: 350, npl: 0.9 },
    { name: '北城', dep: 190, loan: 150, npl: 1.8 },
  ];
  const [sortBy, setSortBy] = useState('dep');
  const [maxNpl, setMaxNpl] = useState(2);

  const kept = DATA.filter((d) => d.npl <= maxNpl);
  const sorted = [...kept].sort((a, b) => b[sortBy] - a[sortBy]);
  const dropped = DATA.filter((d) => d.npl > maxNpl);

  const unitOf = { dep: '亿元', loan: '亿元', npl: '%' }[sortBy];
  const labelOf = { dep: '存款', loan: '贷款', npl: '不良率' }[sortBy];

  const rows = sorted.map((d) => ({
    网点: d.name,
    存款: d.dep,
    贷款: d.loan,
    不良率: d.npl,
    存贷比: Math.round((d.loan / d.dep) * 1000) / 10,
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
            { value: 'dep', label: '存款' },
            { value: 'loan', label: '贷款' },
            { value: 'npl', label: '不良率' },
          ]}
          onChange={setSortBy}
        />
        <Slider
          label="不良率上限"
          value={maxNpl}
          min={0}
          max={2}
          step={0.1}
          unit="%"
          onChange={setMaxNpl}
        />
        {dropped.length > 0 && (
          <Note
            tone="warning"
            text={`已剔除不良率超过 ${maxNpl}% 的网点：${dropped.map((d) => `${d.name}（${d.npl}%）`).join('、')}`}
          />
        )}
      </Section>

      <Section title="汇总（入选网点）">
        <Stack direction="row">
          <Stat label="入选网点" value={kept.length} unit="家" />
          <Stat label="存款合计" value={sum('dep')} unit="亿元" />
          <Stat label="贷款合计" value={sum('loan')} unit="亿元" />
        </Stack>
      </Section>

      <Section title={`按${labelOf}降序`}>
        <Chart type="bar" data={chartData} x="name" y={['value']} unit={unitOf} />
        <Table
          columns={[
            { key: '网点', title: '网点' },
            { key: '存款', title: '存款（亿元）' },
            { key: '贷款', title: '贷款（亿元）' },
            { key: '不良率', title: '不良率（%）' },
            { key: '存贷比', title: '存贷比（%）' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
