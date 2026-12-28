export default function App() {
  const data = [
    { name: '东城', sales: 320, cost: 210, ret: 0.7 },
    { name: '西城', sales: 280, cost: 260, ret: 1.3 },
    { name: '南城', sales: 410, cost: 350, ret: 0.9 },
    { name: '北城', sales: 190, cost: 150, ret: 1.8 },
  ];
  const units = { sales: '亿元', cost: '亿元', ret: '%' };
  const [sortKey, setSortKey] = useState('sales');
  const [cap, setCap] = useState(2);

  const limit = Math.round(cap * 10) / 10;
  const filtered = data
    .filter(d => d.ret <= limit)
    .sort((a, b) => b[sortKey] - a[sortKey]);
  const excluded = data.filter(d => d.ret > limit).map(d => d.name);

  const rows = filtered.map(d => ({
    name: d.name,
    sales: d.sales + ' 亿元',
    cost: d.cost + ' 亿元',
    ret: d.ret.toFixed(1) + '%',
  }));

  const totalSales = filtered.reduce((s, d) => s + d.sales, 0);
  const totalCost = filtered.reduce((s, d) => s + d.cost, 0);
  const avgRet = filtered.length
    ? (filtered.reduce((s, d) => s + d.ret, 0) / filtered.length).toFixed(2) + '%'
    : '—';
  const chartData = filtered.map(d => ({ name: d.name, value: d[sortKey] }));

  return (
    <Stack>
      <Section title="排序与筛选">
        <Select
          label="排序字段（从高到低）"
          value={sortKey}
          options={[
            { value: 'sales', label: '销售额' },
            { value: 'cost', label: '成本' },
            { value: 'ret', label: '退货率' },
          ]}
          onChange={setSortKey}
        />
        <Slider
          label="退货率上限"
          value={cap}
          min={0.5}
          max={2}
          step={0.1}
          unit="%"
          onChange={setCap}
        />
      </Section>

      <Stack direction="row">
        <Stat label="纳入门店" value={filtered.length} unit="家" />
        <Stat label="销售额合计" value={totalSales} unit="亿元" />
        <Stat label="成本合计" value={totalCost} unit="亿元" />
        <Stat label="平均退货率" value={avgRet} />
      </Stack>

      {excluded.length > 0 && (
        <Note text={excluded.join('、') + ' 的退货率超过上限 ' + limit.toFixed(1) + '%，已从榜单筛除。'} tone="warning" />
      )}
      {filtered.length === 0 && (
        <Note text="当前上限下没有门店符合条件，请调高退货率上限。" tone="error" />
      )}

      <Table
        columns={[
          { key: 'name', title: '门店' },
          { key: 'sales', title: '销售额' },
          { key: 'cost', title: '成本' },
          { key: 'ret', title: '退货率' },
        ]}
        rows={rows}
      />

      <Chart type="bar" data={chartData} x="name" y={['value']} unit={units[sortKey]} />
    </Stack>
  );
}
