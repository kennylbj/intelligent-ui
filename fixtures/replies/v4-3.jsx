export default function App() {
  const [unit, setUnit] = useState('万元');
  const rate = unit === '万元' ? 1 : 10000;
  const deposit = 523000 / rate;
  const loan = 418000 / rate;
  const rows = [
    { name: '存款', amount: deposit },
    { name: '贷款', amount: loan },
  ];
  return (
    <Stack>
      <Section title="存贷款余额">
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
          <Stat label="存款余额" value={deposit} unit={unit} />
          <Stat label="贷款余额" value={loan} unit={unit} />
          <Stat label="存贷比" value={(418000 / 523000 * 100).toFixed(2)} unit="%" />
        </Stack>
        <Note text={`当前按 ${unit} 显示：存款 ${deposit} ${unit}，贷款 ${loan} ${unit}。`} tone="info" />
      </Section>
      <Section title="存贷款对比">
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
