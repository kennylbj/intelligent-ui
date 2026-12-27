export default function App() {
  const branches = [
    { name: '东城', deposit: 320, loan: 210, npl: 0.7 },
    { name: '西城', deposit: 280, loan: 260, npl: 1.3 },
    { name: '南城', deposit: 410, loan: 350, npl: 0.9 },
    { name: '北城', deposit: 190, loan: 150, npl: 1.8 },
  ];
  const [sortField, setSortField] = useState('deposit');
  const [limit, setLimit] = useState(2);

  const filtered = branches.filter(b => b.npl <= limit).sort((a, b) => b[sortField] - a[sortField]);
  const totalDeposit = filtered.reduce((s, b) => s + b.deposit, 0);
  const totalLoan = filtered.reduce((s, b) => s + b.loan, 0);
  const avgNpl = filtered.length ? filtered.reduce((s, b) => s + b.npl, 0) / filtered.length : 0;

  const rows = filtered.map(b => ({
    网点: b.name,
    存款: b.deposit,
    贷款: b.loan,
    不良率: b.npl,
  }));

  return (
    <Stack>
      <Section title="筛选与排序">
        <Select
          label="排序字段（由高到低）"
          value={sortField}
          onChange={setSortField}
          options={[
            { value: 'deposit', label: '存款' },
            { value: 'loan', label: '贷款' },
            { value: 'npl', label: '不良率' },
          ]}
        />
        <Slider label="不良率上限" value={limit} onChange={setLimit} min={0.5} max={2} step={0.1} unit="%" />
        <Note
          text={filtered.length === branches.length
            ? '当前上限已覆盖全部网点。'
            : `已剔除不良率高于 ${limit.toFixed(1)}% 的网点。`}
          tone="info"
        />
      </Section>

      <Stack direction="row">
        <Stat label="纳入网点数" value={filtered.length} unit="个" />
        <Stat label="存款合计" value={totalDeposit} unit="亿元" />
        <Stat label="贷款合计" value={totalLoan} unit="亿元" />
        <Stat label="平均不良率" value={avgNpl.toFixed(2)} unit="%" tone={avgNpl >= 1.5 ? 'warning' : 'success'} />
      </Stack>

      <Section title={`网点排名（按${{ deposit: '存款', loan: '贷款', npl: '不良率' }[sortField]}降序）`}>
        <Table
          columns={[
            { key: '网点', title: '网点' },
            { key: '存款', title: '存款（亿元）' },
            { key: '贷款', title: '贷款（亿元）' },
            { key: '不良率', title: '不良率（%）' },
          ]}
          rows={rows}
        />
      </Section>

      <Chart
        type="bar"
        data={filtered}
        x="name"
        y={['deposit', 'loan']}
        unit="亿元"
      />
    </Stack>
  );
}
