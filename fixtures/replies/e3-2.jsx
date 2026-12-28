export default function App() {
  const contracts = [
    { name: '采购合同A', dept: '办公室', amount: 120 },
    { name: '销售系统维护', dept: '市场处', amount: 85 },
    { name: '机房改造', dept: '科技处', amount: 260 },
    { name: '保洁服务', dept: '后勤处', amount: 64 },
    { name: '广告投放服务', dept: '市场处', amount: 42 },
    { name: '网络设备', dept: '科技处', amount: 98 },
  ];
  const [dept, setDept] = useState('全部');
  const [onlyBig, setOnlyBig] = useState(false);
  const depts = ['全部', ...Array.from(new Set(contracts.map(c => c.dept)))];
  const threshold = 80;
  const bigFiltered = onlyBig ? contracts.filter(c => c.amount >= threshold) : contracts;
  const rows = dept === '全部' ? bigFiltered : bigFiltered.filter(c => c.dept === dept);
  const total = rows.reduce((s, c) => s + c.amount, 0);
  const byDept = depts.slice(1).map(d => ({
    dept: d,
    amount: bigFiltered.filter(c => c.dept === d).reduce((s, c) => s + c.amount, 0),
  }));
  return (
    <Stack>
      <Section title="筛选">
        <Select label="部门" value={dept} options={depts.map(d => ({ value: d, label: d }))} onChange={setDept} />
        <Switch label={'只看 ' + threshold + ' 万元以上'} value={onlyBig} onChange={setOnlyBig} />
        <Stack row>
          <Stat label="合同数量" value={rows.length} unit="份" />
          <Stat label="金额合计" value={total} unit="万元" tone="warning" />
        </Stack>
      </Section>
      <Section title={dept === '全部' ? '全部合同' : dept + ' 合同'}>
        <Table
          columns={[
            { key: 'name', title: '合同名称' },
            { key: 'dept', title: '部门' },
            { key: 'amount', title: '金额（万元）' },
          ]}
          rows={rows}
        />
      </Section>
      <Chart type="bar" data={byDept} x="dept" y={['amount']} unit="万元" />
    </Stack>
  );
}
