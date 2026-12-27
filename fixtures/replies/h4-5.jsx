export default function App() {
  const data = [
    { name: '东城', deposit: 320, loan: 210, npl: 0.7 },
    { name: '西城', deposit: 280, loan: 260, npl: 1.3 },
    { name: '南城', deposit: 410, loan: 350, npl: 0.9 },
    { name: '北城', deposit: 190, loan: 150, npl: 1.8 },
  ];
  const [sortKey, setSortKey] = useState('deposit');
  const [limit, setLimit] = useState(2);
  const kept = data.filter(d => d.npl <= limit).sort((a, b) => b[sortKey] - a[sortKey]);
  const rows = kept.map(d => ({
    name: d.name,
    deposit: d.deposit + ' 亿元',
    loan: d.loan + ' 亿元',
    npl: d.npl.toFixed(1) + '%',
  }));
  return (
    <Stack>
      <Section title="筛选条件">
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
        <Slider label="不良率上限" value={limit} onChange={setLimit} min={0} max={2} step={0.1} unit="%" />
      </Section>
      <Section title="符合条件的网点">
        <Stat label="入选网点" value={kept.length} unit="家" tone={kept.length < data.length ? 'warning' : 'success'} />
        <Table
          columns={[
            { key: 'name', title: '网点' },
            { key: 'deposit', title: '存款' },
            { key: 'loan', title: '贷款' },
            { key: 'npl', title: '不良率' },
          ]}
          rows={rows}
        />
        {kept.length < data.length && <Note text={`已按不良率 ${limit}% 上限筛除 ${data.length - kept.length} 家`} tone="info" />}
      </Section>
    </Stack>
  );
}
