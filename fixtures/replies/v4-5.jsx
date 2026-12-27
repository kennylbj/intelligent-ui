export default function App() {
  const [unit, setUnit] = useState('万元');
  const k = unit === '万元' ? 10000 : 100000000;
  const dep = 523000 / k * 10000; // 万元基准折算
  const loan = 418000 / k * 10000;
  return (
    <Stack>
      <Select
        label="单位"
        value={unit}
        options={[{ value: '万元', label: '万元' }, { value: '亿元', label: '亿元' }]}
        onChange={setUnit}
      />
      <Stack row>
        <Stat label="存款" value={dep} unit={unit} />
        <Stat label="贷款" value={loan} unit={unit} />
      </Stack>
      <Note text={`存贷差 ${(523000 - 418000) / k * 10000} ${unit}`} />
    </Stack>
  );
}
