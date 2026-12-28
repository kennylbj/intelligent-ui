export default function App() {
  const [unit, setUnit] = useState('万元');
  const income = 523000;
  const spent = 418000;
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
      <Section title="收支情况">
        <Stat label="收入" value={show(income)} unit={unit} />
        <Stat label="支出" value={show(spent)} unit={unit} />
      </Section>
    </Stack>
  );
}
