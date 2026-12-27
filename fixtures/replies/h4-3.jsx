export default function App() {
  const data = [
    { name: '东城', deposit: 320, loan: 210, npl: 0.7 },
    { name: '西城', deposit: 280, loan: 260, npl: 1.3 },
    { name: '南城', deposit: 410, loan: 350, npl: 0.9 },
    { name: '北城', deposit: 190, loan: 150, npl: 1.8 },
  ];
  const units = { deposit: '亿元', loan: '亿元', npl: '%' };
  const [sortKey, setSortKey] = useState('deposit');
  const [cap, setCap] = useState(2);

  const limit = Math.round(cap * 10) / 10;
  const filtered = data
    .filter(d => d.npl <= limit)
    .sort((a, b) => b[sortKey] - a[sortKey]);
  const excluded = data.filter(d => d.npl > limit).map(d => d.name);

  const rows = filtered.map(d => ({
    name: d.name,
    deposit: d.deposit + ' 亿元',
    loan: d.loan + ' 亿元',
    npl: d.npl.toFixed(1) + '%',
  }));

  const totalDeposit = filtered.reduce((s, d) => s + d.deposit, 0);
  const totalLoan = filtered.reduce((s, d) => s + d.loan, 0);
  const avgNpl = filtered.length
    ? (filtered.reduce((s, d) => s + d.npl, 0) / filtered.length).toFixed(2) + '%'
    : '—';
  const chartData = filtered.map(d => ({ name: d.name, value: d[sortKey] }));

  return (
    <Stack>
      <Section title="排序与筛选">
        <Select
          label="排序字段（从高到低）"
          value={sortKey}
          options={[
            { value: 'deposit', label: '存款' },
            { value: 'loan', label: '贷款' },
            { value: 'npl', label: '不良率' },
          ]}
          onChange={setSortKey}
        />
        <Slider
          label="不良率上限"
          value={cap}
          min={0.5}
          max={2}
          step={0.1}
          unit="%"
          onChange={setCap}
        />
      </Section>

      <Stack direction="row">
        <Stat label="纳入网点" value={filtered.length} unit="家" />
        <Stat label="存款合计" value={totalDeposit} unit="亿元" />
        <Stat label="贷款合计" value={totalLoan} unit="亿元" />
        <Stat label="平均不良率" value={avgNpl} />
      </Stack>

      {excluded.length > 0 && (
        <Note text={excluded.join('、') + ' 的不良率超过上限 ' + limit.toFixed(1) + '%，已从榜单筛除。'} tone="warning" />
      )}
      {filtered.length === 0 && (
        <Note text="当前上限下没有网点符合条件，请调高不良率上限。" tone="error" />
      )}

      <Table
        columns={[
          { key: 'name', title: '网点' },
          { key: 'deposit', title: '存款' },
          { key: 'loan', title: '贷款' },
          { key: 'npl', title: '不良率' },
        ]}
        rows={rows}
      />

      <Chart type="bar" data={chartData} x="name" y={['value']} unit={units[sortKey]} />
    </Stack>
  );
}
