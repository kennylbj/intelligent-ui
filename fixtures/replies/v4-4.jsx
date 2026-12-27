export default function App() {
  const [unit, setUnit] = useState('万元');
  const deposit = 523000;
  const loan = 418000;
  const show = (v) => (unit === '亿元' ? v / 10000 : v);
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
      <Section title="存贷款情况">
        <Stat label="存款" value={show(deposit)} unit={unit} />
        <Stat label="贷款" value={show(loan)} unit={unit} />
      </Section>
    </Stack>
  );
}
