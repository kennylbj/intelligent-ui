export default function App() {
  const data = [
    { name: '东城', deposit: 320, loan: 210, npl: 0.7 },
    { name: '西城', deposit: 280, loan: 260, npl: 1.3 },
    { name: '南城', deposit: 410, loan: 350, npl: 0.9 },
    { name: '北城', deposit: 190, loan: 150, npl: 1.8 },
  ];
  const [sortKey, setSortKey] = useState('deposit');
  const [cap, setCap] = useState(2);
  const rows = data
    .filter((d) => d.npl <= cap)
    .sort((a, b) => b[sortKey] - a[sortKey])
    .map((d) => ({ 网点: d.name, 存款: d.deposit, 贷款: d.loan, 不良率: d.npl }));

  return (
    <Stack>
      <Section title="排序与筛选">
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
        <Slider label="不良率上限" value={cap} onChange={setCap} min={0.5} max={2} step={0.1} unit="%" />
        <Stat label="符合条件网点" value={rows.length} unit="家" />
      </Section>
      <Table
        columns={[
          { key: '网点', title: '网点' },
          { key: '存款', title: '存款（亿元）' },
          { key: '贷款', title: '贷款（亿元）' },
          { key: '不良率', title: '不良率（%）' },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
