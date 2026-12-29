export default function App() {
  const rows = [
    { dept: '部门 A', revenue: 1200, returnRate: 0.8, profit: 36 },
    { dept: '部门 B', revenue: 980, returnRate: 1.2, profit: 28 },
    { dept: '部门 C', revenue: 1530, returnRate: 0.6, profit: 45 },
  ];
  const chartData = rows.map((r) => ({ dept: r.dept, 利润: r.profit }));
  return (
    <Stack>
      <Table
        columns={[
          { key: 'dept', title: '部门' },
          { key: 'revenue', title: '收入（万元）' },
          { key: 'returnRate', title: '退货率（%）' },
          { key: 'profit', title: '利润（万元）' },
        ]}
        rows={rows}
      />
      <Chart type="bar" data={chartData} x="dept" y={['利润']} unit="万元" title="各部门利润对比（万元）" />
    </Stack>
  );
}
