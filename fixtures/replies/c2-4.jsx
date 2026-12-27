export default function App() {
  const [principal, setPrincipal] = useState(500000);
  const [rate, setRate] = useState(1.5);
  const [years, setYears] = useState(3);

  const interest = principal * rate / 100 * years;
  const fmt = (v) => v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <Stack>
      <Section title="存款条件">
        <NumberInput label="本金" value={principal} onChange={setPrincipal} min={0} step={10000} unit="元" />
        <Slider label="年利率" value={rate} onChange={setRate} min={0.05} max={10} step={0.05} unit="%" />
        <Slider label="存期" value={years} onChange={setYears} min={1} max={30} step={1} unit="年" />
      </Section>
      <Section title="试算结果（单利）">
        <Stack row>
          <Stat label="利息" value={fmt(interest)} unit="元" />
          <Stat label="本息合计" value={fmt(principal + interest)} unit="元" />
        </Stack>
        <Text content={`利息 = ${fmt(principal)} × ${rate}% × ${years} = ${fmt(interest)} 元`} muted />
      </Section>
    </Stack>
  );
}
