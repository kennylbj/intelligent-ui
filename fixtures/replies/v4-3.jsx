export default function App() {
  const [unit, setUnit] = useState('万元');
  const rate = unit === '万元' ? 1 : 10000;
  const income = 523000 / rate;
  const spent = 418000 / rate;
  const rows = [
    { name: '收入', amount: income },
    { name: '支出', amount: spent },
  ];
  return (
    <Stack>
      <Section title="收支金额">
        <Select
          label="单位"
          value={unit}
          options={[
            { value: '万元', label: '万元' },
            { value: '亿元', label: '亿元' },
          ]}
          onChange={setUnit}
        />
        <Stack row>
          <Stat label="收入" value={income} unit={unit} />
          <Stat label="支出" value={spent} unit={unit} />
          <Stat label="收支比" value={(418000 / 523000 * 100).toFixed(2)} unit="%" />
        </Stack>
        <Note text={`当前按 ${unit} 显示：收入 ${income} ${unit}，支出 ${spent} ${unit}。`} tone="info" />
      </Section>
      <Section title="收支对比">
        <Chart type="bar" data={rows} x="name" y={['amount']} unit={unit} />
      </Section>
      <Table
        columns={[
          { key: 'name', title: '项目' },
          { key: 'amount', title: `金额（${unit}）` },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
