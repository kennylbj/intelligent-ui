export default function App() {
  const data = [
    { name: '东城', sales: 320, cost: 210, ret: 0.7 },
    { name: '西城', sales: 280, cost: 260, ret: 1.3 },
    { name: '南城', sales: 410, cost: 350, ret: 0.9 },
    { name: '北城', sales: 190, cost: 150, ret: 1.8 },
  ];
  const [sortKey, setSortKey] = useState('sales');
  const [limit, setLimit] = useState(2);
  const kept = data.filter(d => d.ret <= limit).sort((a, b) => b[sortKey] - a[sortKey]);
  const rows = kept.map(d => ({
    name: d.name,
    sales: d.sales + ' 亿元',
    cost: d.cost + ' 亿元',
    ret: d.ret.toFixed(1) + '%',
  }));
  return (
    <Stack>
      <Section title="筛选条件">
        <Select
          label="排序字段（从高到低）"
          value={sortKey}
          onChange={setSortKey}
          options={[
            { value: 'sales', label: '销售额' },
            { value: 'cost', label: '成本' },
            { value: 'ret', label: '退货率' },
          ]}
        />
        <Slider label="退货率上限" value={limit} onChange={setLimit} min={0} max={2} step={0.1} unit="%" />
      </Section>
      <Section title="符合条件的门店">
        <Stat label="入选门店" value={kept.length} unit="家" tone={kept.length < data.length ? 'warning' : 'success'} />
        <Table
          columns={[
            { key: 'name', title: '门店' },
            { key: 'sales', title: '销售额' },
            { key: 'cost', title: '成本' },
            { key: 'ret', title: '退货率' },
          ]}
          rows={rows}
        />
        {kept.length < data.length && <Note text={`已按退货率 ${limit}% 上限筛除 ${data.length - kept.length} 家`} tone="info" />}
      </Section>
    </Stack>
  );
}
