export default function App() {
  const [unit, setUnit] = useState('万元');
  const incomes = 523000;
  const spents = 418000;
  const divisor = unit === '亿元' ? 10000 : 1;
  const digits = unit === '亿元' ? 2 : 0;
  const fmt = (v) =>
    (v / divisor).toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });

  const rows = [
    { item: '收入', value: fmt(incomes) },
    { item: '支出', value: fmt(spents) },
    { item: '收支差（收入−支出）', value: fmt(incomes - spents) },
  ];

  return (
    <Stack>
      <Select
        label="单位"
        value={unit}
        options={[
          { value: '万元', label: '万元' },
          { value: '亿元', label: '亿元' },
        ]}
        onChange={setUnit}
      />
      <Stack direction="row">
        <Stat label="收入" value={fmt(incomes)} unit={unit} />
        <Stat label="支出" value={fmt(spents)} unit={unit} />
        <Stat label="收支差" value={fmt(incomes - spents)} unit={unit} tone="success" />
        <Stat label="收支比" value={(spents / incomes * 100).toFixed(2)} unit="%" />
      </Stack>
      <Section title="对照明细">
        <Table
          columns={[
            { key: 'item', title: '项目' },
            { key: 'value', title: unit === '亿元' ? '金额（亿元）' : '金额（万元）' },
          ]}
          rows={rows}
        />
      </Section>
      <Chart
        type="bar"
        data={[
          { name: '收入', amount: incomes / divisor },
          { name: '支出', amount: spents / divisor },
        ]}
        x="name"
        y={['amount']}
        unit={unit}
      />
    </Stack>
  );
}
