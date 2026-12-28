export default function App() {
  const shops = [
    { name: '东城', sales: 320, cost: 210, ret: 0.7 },
    { name: '西城', sales: 280, cost: 260, ret: 1.3 },
    { name: '南城', sales: 410, cost: 350, ret: 0.9 },
    { name: '北城', sales: 190, cost: 150, ret: 1.8 },
  ];
  const [sortField, setSortField] = useState('sales');
  const [limit, setLimit] = useState(2);

  const filtered = shops.filter(b => b.ret <= limit).sort((a, b) => b[sortField] - a[sortField]);
  const totalSales = filtered.reduce((s, b) => s + b.sales, 0);
  const totalCost = filtered.reduce((s, b) => s + b.cost, 0);
  const avgRet = filtered.length ? filtered.reduce((s, b) => s + b.ret, 0) / filtered.length : 0;

  const rows = filtered.map(b => ({
    门店: b.name,
    销售额: b.sales,
    成本: b.cost,
    退货率: b.ret,
  }));

  return (
    <Stack>
      <Section title="筛选与排序">
        <Select
          label="排序字段（由高到低）"
          value={sortField}
          onChange={setSortField}
          options={[
            { value: 'sales', label: '销售额' },
            { value: 'cost', label: '成本' },
            { value: 'ret', label: '退货率' },
          ]}
        />
        <Slider label="退货率上限" value={limit} onChange={setLimit} min={0.5} max={2} step={0.1} unit="%" />
        <Note
          text={filtered.length === shops.length
            ? '当前上限已覆盖全部门店。'
            : `已剔除退货率高于 ${limit.toFixed(1)}% 的门店。`}
          tone="info"
        />
      </Section>

      <Stack direction="row">
        <Stat label="纳入门店数" value={filtered.length} unit="个" />
        <Stat label="销售额合计" value={totalSales} unit="亿元" />
        <Stat label="成本合计" value={totalCost} unit="亿元" />
        <Stat label="平均退货率" value={avgRet.toFixed(2)} unit="%" tone={avgRet >= 1.5 ? 'warning' : 'success'} />
      </Stack>

      <Section title={`门店排名（按${{ sales: '销售额', cost: '成本', ret: '退货率' }[sortField]}降序）`}>
        <Table
          columns={[
            { key: '门店', title: '门店' },
            { key: '销售额', title: '销售额（亿元）' },
            { key: '成本', title: '成本（亿元）' },
            { key: '退货率', title: '退货率（%）' },
          ]}
          rows={rows}
        />
      </Section>

      <Chart
        type="bar"
        data={filtered}
        x="name"
        y={['sales', 'cost']}
        unit="亿元"
      />
    </Stack>
  );
}
