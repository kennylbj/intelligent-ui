export default function App() {
  const data = [
    { name: '采购合同A', dept: '办公室', amount: 120 },
    { name: '销售系统维护', dept: '市场处', amount: 85 },
    { name: '机房改造', dept: '科技处', amount: 260 },
    { name: '保洁服务', dept: '后勤处', amount: 64 },
    { name: '广告投放服务', dept: '市场处', amount: 42 },
    { name: '网络设备', dept: '科技处', amount: 98 },
  ];
  const [dept, setDept] = useState('全部');
  const [onlyBig, setOnlyBig] = useState(false);
  const depts = ['全部', '办公室', '市场处', '科技处', '后勤处'];
  const options = depts.map(d => ({ value: d, label: d }));
  const filtered = data.filter(c =>
    (dept === '全部' || c.dept === dept) && (!onlyBig || c.amount >= 80)
  );
  const rows = filtered.map(c => ({ ...c, amount: c.amount + ' 万元' }));
  const total = filtered.reduce((s, c) => s + c.amount, 0);
  const byDept = ['办公室', '市场处', '科技处', '后勤处']
    .map(d => ({
      dept: d,
      amount: filtered.filter(c => c.dept === d).reduce((s, c) => s + c.amount, 0),
    }))
    .filter(r => r.amount > 0);
  return (
    <Stack>
      <Section title="筛选条件">
        <Select label="部门" value={dept} options={options} onChange={setDept} />
        <Switch label="只看 80 万元以上" value={onlyBig} onChange={setOnlyBig} />
        <Stack direction="row">
          <Stat label="合同数" value={rows.length} unit="份" />
          <Stat label="金额合计" value={total} unit="万元" />
        </Stack>
      </Section>
      <Section title="筛选结果">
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
