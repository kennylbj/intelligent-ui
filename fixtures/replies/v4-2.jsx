export default function App() {
  const [unit, setUnit] = useState('万元');
  const deposit = 523000; // 万元
  const loan = 418000;    // 万元
  const factor = unit === '万元' ? 1 : 10000;
  const fmt = (v) => (unit === '万元' ? Math.round(v / factor).toLocaleString() : (v / factor).toFixed(2));
  return (
    <Stack>
      <Section title="单位设置">
        <Select
          label="金额单位"
          value={unit}
          options={[
            { value: '万元', label: '万元' },
            { value: '亿元', label: '亿元' },
          ]}
          onChange={setUnit}
        />
      </Section>
      <Section title={`存贷款余额（${unit}）`}>
        <Stat label="存款" value={fmt(deposit)} unit={unit} tone="success" />
        <Stat label="贷款" value={fmt(loan)} unit={unit} />
        <Stat label="存贷比" value={((loan / deposit) * 100).toFixed(2)} unit="%" tone="warning" />
      </Section>
      <Note text={`按当前单位，存款 ${fmt(deposit)} ${unit}，贷款 ${fmt(loan)} ${unit}，贷款约为存款的 ${((loan / deposit) * 100).toFixed(2)}%。`} tone="info" />
    </Stack>
  );
}
