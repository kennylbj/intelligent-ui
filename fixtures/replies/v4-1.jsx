export default function App() {
  const [unit, setUnit] = useState('万元');
  const deposits = 523000;
  const loans = 418000;
  const divisor = unit === '亿元' ? 10000 : 1;
  const digits = unit === '亿元' ? 2 : 0;
  const fmt = (v) =>
    (v / divisor).toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });

  const rows = [
    { item: '存款', value: fmt(deposits) },
    { item: '贷款', value: fmt(loans) },
    { item: '存贷差（存款−贷款）', value: fmt(deposits - loans) },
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
        <Stat label="存款" value={fmt(deposits)} unit={unit} />
        <Stat label="贷款" value={fmt(loans)} unit={unit} />
        <Stat label="存贷差" value={fmt(deposits - loans)} unit={unit} tone="success" />
        <Stat label="存贷比" value={(loans / deposits * 100).toFixed(2)} unit="%" />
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
          { name: '存款', amount: deposits / divisor },
          { name: '贷款', amount: loans / divisor },
        ]}
        x="name"
        y={['amount']}
        unit={unit}
      />
    </Stack>
  );
}
