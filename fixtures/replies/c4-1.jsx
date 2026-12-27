export default function App() {
  const [income, setIncome] = useState(20000);
  const taxable = Math.max(income - 5000, 0);
  const brackets = [
    { range: '不超过 3,000', upTo: 3000, rate: 3, deduct: 0 },
    { range: '3,000 ~ 12,000', upTo: 12000, rate: 10, deduct: 210 },
    { range: '12,000 ~ 25,000', upTo: 25000, rate: 20, deduct: 1410 },
    { range: '25,000 ~ 35,000', upTo: 35000, rate: 25, deduct: 2660 },
    { range: '超过 35,000', upTo: Infinity, rate: 30, deduct: 4410 },
  ];
  const cur = taxable > 0 ? (brackets.find((b) => taxable <= b.upTo) || brackets[brackets.length - 1]) : null;
  const rawTax = cur ? taxable * cur.rate / 100 - cur.deduct : 0;
  const tax = Math.round(Math.max(rawTax, 0) * 100) / 100;
  const net = Math.round((income - tax) * 100) / 100;
  const rows = brackets.map((b) => ({
    range: b.range,
    rate: b.rate + '%',
    deduct: b.deduct,
    active: cur && b.upTo === cur.upTo ? '← 当前档' : '',
  }));
  const pie = [
    { name: '税后收入', value: net },
    { name: '个人所得税', value: tax },
  ];
  return (
    <Stack>
      <Section title="月收入">
        <Slider label="拖动调整" value={income} onChange={setIncome} min={0} max={100000} step={500} unit="元" />
        <NumberInput label="精确输入" value={income} onChange={setIncome} min={0} max={1000000} step={100} unit="元" />
      </Section>
      <Section title="计算结果">
        <Stack row>
          <Stat label="应纳税所得额" value={taxable} unit="元" />
          <Stat label="适用税率" value={cur ? cur.rate + '%' : '—'} />
          <Stat label="应纳个税" value={tax} unit="元" />
          <Stat label="税后到手" value={net} unit="元" tone="success" />
        </Stack>
        <Text
          content={cur
            ? `应纳税所得额 ${taxable} 元 × ${cur.rate}% − 速算扣除 ${cur.deduct} = 个税 ${tax} 元`
            : '月收入不超过 5000 元，应纳税所得额为 0，无需缴税。'}
          muted
        />
      </Section>
      <Chart type="pie" data={pie} x="name" y={['value']} unit="元" />
      <Section title="税率表">
        <Table
          columns={[
            { key: 'range', title: '应纳税所得额' },
            { key: 'rate', title: '税率' },
            { key: 'deduct', title: '速算扣除数' },
            { key: 'active', title: '' },
          ]}
          rows={rows}
        />
      </Section>
      <Note text="此计算仅按月收入减 5000 元起征点得出应纳税所得额，未考虑社保公积金、专项附加扣除及其他减免。" tone="info" />
    </Stack>
  );
}
