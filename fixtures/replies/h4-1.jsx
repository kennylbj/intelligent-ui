export default function App() {
  const data = [
    { name: '东城', deposit: 320, loan: 210, npl: 0.7 },
    { name: '西城', deposit: 280, loan: 260, npl: 1.3 },
    { name: '南城', deposit: 410, loan: 350, npl: 0.9 },
    { name: '北城', deposit: 190, loan: 150, npl: 1.8 },
  ];
  const [sortKey, setSortKey] = useState('deposit');
  const [maxNpl, setMaxNpl] = useState(2);

  const labels = { deposit: '存款', loan: '贷款', npl: '不良率' };

  const rows = data
    .filter((r) => r.npl <= maxNpl)
    .sort((a, b) => b[sortKey] - a[sortKey])
    .map((r, i) => ({ rank: i + 1, name: r.name, deposit: r.deposit, loan: r.loan, npl: r.npl }));

  const totalDeposit = rows.reduce((s, r) => s + r.deposit, 0);
  const totalLoan = rows.reduce((s, r) => s + r.loan, 0);
  const avgNpl = rows.length ? rows.reduce((s, r) => s + r.npl, 0) / rows.length : 0;

  const columns = [
    { key: 'rank', title: '排名' },
    { key: 'name', title: '网点' },
    { key: 'deposit', title: '存款（亿元）' },
    { key: 'loan', title: '贷款（亿元）' },
    { key: 'npl', title: '不良率（%）' },
  ];

  const chartData = rows.map((r) => ({ name: r.name, value: r[sortKey] }));

  return (
    <Stack>
      <Section title="筛选与排序">
        <Select
          label="排序字段（从高到低）"
          value={sortKey}
          onChange={setSortKey}
          options={[
            { value: 'deposit', label: '存款' },
            { value: 'loan', label: '贷款' },
            { value: 'npl', label: '不良率' },
          ]}
        />
        <Slider label="不良率上限" value={maxNpl} onChange={setMaxNpl} min={0.5} max={2} step={0.1} unit="%" />
        <Text content={`当前按${labels[sortKey]}降序排列，仅保留不良率 ≤ ${maxNpl.toFixed(1)}% 的网点。`} muted />
      </Section>

      <Stack row>
        <Stat label="符合条件网点" value={rows.length} unit="家" />
        <Stat label="存款合计" value={totalDeposit} unit="亿元" />
        <Stat label="贷款合计" value={totalLoan} unit="亿元" />
        <Stat label="平均不良率" value={avgNpl.toFixed(2)} unit="%" tone={avgNpl > 1.5 ? 'warning' : 'success'} />
      </Stack>

      {rows.length === 0 && <Note text="当前上限下没有符合条件的网点，请调高不良率上限。" tone="warning" />}
      {rows.length > 0 && <Table columns={columns} rows={rows} />}
      {rows.length > 0 && (
        <Chart type="bar" data={chartData} x="name" y={['value']} unit={sortKey === 'npl' ? '%' : '亿元'} />
      )}
    </Stack>
  );
}
