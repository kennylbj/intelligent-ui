export default function App() {
  const contracts = [
    { name: '采购合同A', dept: '办公室', amount: 120 },
    { name: '信贷系统维护', dept: '信贷处', amount: 85 },
    { name: '机房改造', dept: '科技处', amount: 260 },
    { name: '押运服务', dept: '保卫处', amount: 64 },
    { name: '征信查询服务', dept: '信贷处', amount: 42 },
    { name: '网络设备', dept: '科技处', amount: 98 },
  ];
  const depts = Array.from(new Set(contracts.map(c => c.dept)));
  const [dept, setDept] = useState('全部');

  const shown = dept === '全部' ? contracts : contracts.filter(c => c.dept === dept);
  const total = shown.reduce((s, c) => s + c.amount, 0);

  const options = [{ value: '全部', label: '全部部门' }, ...depts.map(d => ({ value: d, label: d }))];

  const deptStats = depts.map(d => {
    const list = contracts.filter(c => c.dept === d);
    return { dept: d, 金额: list.reduce((s, c) => s + c.amount, 0), 份数: list.length };
  });

  return (
    <Stack>
      <Section title="筛选条件">
        <Select label="所属部门" value={dept} options={options} onChange={setDept} />
      </Section>

      <Section title={`汇总（${dept === '全部' ? '全部部门' : dept}）`}>
        <Stack row>
          <Stat label="合同份数" value={shown.length} unit="份" />
          <Stat label="合同金额合计" value={total} unit="万元" />
          <Stat label="单份平均金额" value={shown.length ? (total / shown.length).toFixed(1) : 0} unit="万元" />
        </Stack>
      </Section>

      <Section title="合同明细">
        <Table
          columns={[
            { key: 'name', title: '合同名称' },
            { key: 'dept', title: '部门' },
            { key: 'amount', title: '金额（万元）' },
          ]}
          rows={shown}
        />
      </Section>

      <Section title="各部门金额分布">
        <Chart type="bar" data={deptStats} x="dept" y={['金额']} unit="万元" />
      </Section>
    </Stack>
  );
}
