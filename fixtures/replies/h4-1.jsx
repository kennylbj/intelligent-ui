export default function App() {
  const data = [
    { name: '东城', sales: 320, cost: 210, ret: 0.7 },
    { name: '西城', sales: 280, cost: 260, ret: 1.3 },
    { name: '南城', sales: 410, cost: 350, ret: 0.9 },
    { name: '北城', sales: 190, cost: 150, ret: 1.8 },
  ];
  const [sortKey, setSortKey] = useState('sales');
  const [maxRet, setMaxRet] = useState(2);

  const labels = { sales: '销售额', cost: '成本', ret: '退货率' };

  const rows = data
    .filter((r) => r.ret <= maxRet)
    .sort((a, b) => b[sortKey] - a[sortKey])
    .map((r, i) => ({ rank: i + 1, name: r.name, sales: r.sales, cost: r.cost, ret: r.ret }));

  const totalSales = rows.reduce((s, r) => s + r.sales, 0);
  const totalCost = rows.reduce((s, r) => s + r.cost, 0);
  const avgRet = rows.length ? rows.reduce((s, r) => s + r.ret, 0) / rows.length : 0;

  const columns = [
    { key: 'rank', title: '排名' },
    { key: 'name', title: '门店' },
    { key: 'sales', title: '销售额（亿元）' },
    { key: 'cost', title: '成本（亿元）' },
    { key: 'ret', title: '退货率（%）' },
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
            { value: 'sales', label: '销售额' },
            { value: 'cost', label: '成本' },
            { value: 'ret', label: '退货率' },
          ]}
        />
        <Slider label="退货率上限" value={maxRet} onChange={setMaxRet} min={0.5} max={2} step={0.1} unit="%" />
        <Text content={`当前按${labels[sortKey]}降序排列，仅保留退货率 ≤ ${maxRet.toFixed(1)}% 的门店。`} muted />
      </Section>

      <Stack row>
        <Stat label="符合条件门店" value={rows.length} unit="家" />
        <Stat label="销售额合计" value={totalSales} unit="亿元" />
        <Stat label="成本合计" value={totalCost} unit="亿元" />
        <Stat label="平均退货率" value={avgRet.toFixed(2)} unit="%" tone={avgRet > 1.5 ? 'warning' : 'success'} />
      </Stack>

      {rows.length === 0 && <Note text="当前上限下没有符合条件的门店，请调高退货率上限。" tone="warning" />}
      {rows.length > 0 && <Table columns={columns} rows={rows} />}
      {rows.length > 0 && (
        <Chart type="bar" data={chartData} x="name" y={['value']} unit={sortKey === 'ret' ? '%' : '亿元'} />
      )}
    </Stack>
  );
}
