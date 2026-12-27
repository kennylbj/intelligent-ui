export default function App() {
  const data = [
    { name: '采购合同A', dept: '办公室', amount: 120 },
    { name: '信贷系统维护', dept: '信贷处', amount: 85 },
    { name: '机房改造', dept: '科技处', amount: 260 },
    { name: '押运服务', dept: '保卫处', amount: 64 },
    { name: '征信查询服务', dept: '信贷处', amount: 42 },
    { name: '网络设备', dept: '科技处', amount: 98 },
  ];
  const [dept, setDept] = useState('全部');
  const depts = ['全部', '办公室', '信贷处', '科技处', '保卫处'];
  const options = depts.map(d => ({ value: d, label: d }));
  const rows = (dept === '全部' ? data : data.filter(c => c.dept === dept))
    .map(c => ({ ...c, amount: c.amount + ' 万元' }));
  const total = (dept === '全部' ? data : data.filter(c => c.dept === dept))
    .reduce((s, c) => s + c.amount, 0);
  const byDept = ['办公室', '信贷处', '科技处', '保卫处'].map(d => ({
    dept: d,
    amount: data.filter(c => c.dept === d).reduce((s, c) => s + c.amount, 0),
  }));
  return (
    <Stack>
      <Section title="按部门筛选">
        <Select label="部门" value={dept} options={options} onChange={setDept} />
        <Stack direction="row">
          <Stat label="合同数" value={rows.length} unit="份" />
          <Stat label="金额合计" value={total} unit="万元" />
        </Stack>
      </Section>
      <Section title={dept === '全部' ? '全部合同' : dept + '合同'}>
        <Table
          rows={rows}
          columns={[
            { key: 'name', title: '合同名称' },
            { key: 'dept', title: '部门' },
            { key: 'amount', title: '金额' },
          ]}
        />
      </Section>
      <Chart type="bar" data={byDept} x="dept" y={['amount']} unit="万元" />
    </Stack>
  );
}
