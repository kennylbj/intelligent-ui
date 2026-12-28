export default function App() {
  const data = [
    { name: '采购合同A', dept: '办公室', amount: 120 },
    { name: '销售系统维护', dept: '市场处', amount: 85 },
    { name: '机房改造', dept: '科技处', amount: 260 },
    { name: '保洁服务', dept: '后勤处', amount: 64 },
    { name: '广告投放服务', dept: '市场处', amount: 42 },
    { name: '网络设备', dept: '科技处', amount: 98 },
  ];
  const depts = ['办公室', '市场处', '科技处', '后勤处'];
  const [dept, setDept] = useState('全部');
  const [bigOnly, setBigOnly] = useState(false);

  const rows = data.filter(d => (dept === '全部' || d.dept === dept) && (!bigOnly || d.amount > 80));
  const total = rows.reduce((s, d) => s + d.amount, 0);
  const options = [{ value: '全部', label: '全部部门' }, ...depts.map(d => ({ value: d, label: d }))];

  return (
    <Stack>
      <Section title="筛选条件">
        <Select label="部门" value={dept} options={options} onChange={setDept} />
        <Switch label="只看 80 万元以上" value={bigOnly} onChange={setBigOnly} />
      </Section>
      <Stack row>
        <Stat label="合同数量" value={rows.length} unit="份" />
        <Stat label="合同金额合计" value={total} unit="万元" />
      </Stack>
      {rows.length === 0 ? (
        <Note text="当前筛选条件下没有合同。" tone="warning" />
      ) : (
        <>
          <Chart type="bar" data={rows} x="name" y={['amount']} unit="万元" />
          <Table
            columns={[
              { key: 'name', title: '合同名称' },
              { key: 'dept', title: '部门' },
              { key: 'amount', title: '金额（万元）' },
            ]}
            rows={rows}
          />
        </>
      )}
    </Stack>
  );
}
