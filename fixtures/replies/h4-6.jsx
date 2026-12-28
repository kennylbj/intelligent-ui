export default function App() {
  const data = [
    { name: '东城', sales: 320, cost: 210, ret: 0.7 },
    { name: '西城', sales: 280, cost: 260, ret: 1.3 },
    { name: '南城', sales: 410, cost: 350, ret: 0.9 },
    { name: '北城', sales: 190, cost: 150, ret: 1.8 },
  ];
  const [sortKey, setSortKey] = useState('sales');
  const [cap, setCap] = useState(2);
  const rows = data
    .filter((d) => d.ret <= cap)
    .sort((a, b) => b[sortKey] - a[sortKey])
    .map((d) => ({ 门店: d.name, 销售额: d.sales, 成本: d.cost, 退货率: d.ret }));

  return (
    <Stack>
      <Section title="排序与筛选">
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
        <Slider label="退货率上限" value={cap} onChange={setCap} min={0.5} max={2} step={0.1} unit="%" />
        <Stat label="符合条件门店" value={rows.length} unit="家" />
      </Section>
      <Table
        columns={[
          { key: '门店', title: '门店' },
          { key: '销售额', title: '销售额（亿元）' },
          { key: '成本', title: '成本（亿元）' },
          { key: '退货率', title: '退货率（%）' },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
