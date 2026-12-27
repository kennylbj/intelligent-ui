export default function App() {
  const contracts = [
    { name: '采购合同A', dept: '办公室', amount: 120 },
    { name: '信贷系统维护', dept: '信贷处', amount: 85 },
    { name: '机房改造', dept: '科技处', amount: 260 },
    { name: '押运服务', dept: '保卫处', amount: 64 },
    { name: '征信查询服务', dept: '信贷处', amount: 42 },
    { name: '网络设备', dept: '科技处', amount: 98 },
  ];
  const depts = ['全部', '办公室', '信贷处', '科技处', '保卫处'];
  const [dept, setDept] = useState('全部');
  const [min, setMin] = useState(0);
  const [onlyHigh, setOnlyHigh] = useState(false);

  const floor = onlyHigh ? Math.max(min, 80) : min;

  const rows = contracts
    .filter(c => (dept === '全部' || c.dept === dept) && c.amount >= floor)
    .sort((a, b) => b.amount - a.amount);

  const total = rows.reduce((s, c) => s + c.amount, 0);
  const top = rows.length ? rows[0].amount : 0;

  const chartData = depts.slice(1).map(d => ({
    dept: d,
    amount: rows.filter(c => c.dept === d).reduce((s, c) => s + c.amount, 0),
  }));

  return (
    <Stack>
      <Section title="筛选条件">
        <Select
          label="部门"
          value={dept}
          options={depts.map(d => ({ value: d, label: d }))}
          onChange={setDept}
        />
        <Switch label="只看 80 万元以上" value={onlyHigh} onChange={setOnlyHigh} />
        <Slider label="金额下限" value={min} min={0} max={300} step={5} unit="万元" onChange={setMin} />
        <Text content={`当前生效下限：${floor} 万元`} muted />
      </Section>

      <Stack direction="row">
        <Stat label="合同笔数" value={rows.length} unit="笔" />
        <Stat label="合计金额" value={total} unit="万元" />
        <Stat label="最大单笔" value={top} unit="万元" />
      </Stack>

      <Section title="合同清单">
        {rows.length === 0 ? (
          <Note text="当前筛选条件下没有合同，请放宽部门或金额下限。" tone="warning" />
        ) : (
          <Table
            columns={[
              { key: 'name', title: '合同' },
              { key: 'dept', title: '部门' },
              { key: 'amount', title: '金额（万元）' },
            ]}
            rows={rows}
          />
        )}
      </Section>

      <Section title="各部门金额分布（按当前筛选）">
        <Chart type="bar" data={chartData} x="dept" y={['amount']} unit="万元" />
      </Section>
    </Stack>
  );
}
