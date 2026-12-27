export default function App() {
  const [tech, setTech] = useState(85);
  const [biz, setBiz] = useState(90);
  const [price, setPrice] = useState(70);

  const w = { tech: 50, biz: 30, price: 20 };
  const items = [
    { name: '技术', score: tech, weight: w.tech, weighted: tech * w.tech / 100 },
    { name: '商务', score: biz, weight: w.biz, weighted: biz * w.biz / 100 },
    { name: '价格', score: price, weight: w.price, weighted: price * w.price / 100 },
  ];
  const total = items.reduce((s, r) => s + r.weighted, 0);
  const rows = items.map(r => ({
    name: r.name,
    score: r.score,
    weight: r.weight + '%',
    weighted: Math.round(r.weighted * 100) / 100,
  }));

  return (
    <Stack>
      <Section title="三项得分">
        <Slider label="技术（占 50%）" value={tech} onChange={setTech} min={0} max={100} step={0.5} unit="分" />
        <Slider label="商务（占 30%）" value={biz} onChange={setBiz} min={0} max={100} step={0.5} unit="分" />
        <Slider label="价格（占 20%）" value={price} onChange={setPrice} min={0} max={100} step={0.5} unit="分" />
      </Section>

      <Stat label="加权总分" value={(Math.round(total * 100) / 100).toFixed(2)} unit="分" />

      <Section title="各项加权贡献">
        <Table
          columns={[
            { key: 'name', title: '项目' },
            { key: 'score', title: '得分' },
            { key: 'weight', title: '权重' },
            { key: 'weighted', title: '加权得分' },
          ]}
          rows={rows}
        />
        <Chart type="pie" data={rows} x="name" y={['weighted']} unit="分" />
      </Section>

      <Note text="计算方式：技术×50% + 商务×30% + 价格×20%，权重固定，只调各项得分。" tone="info" />
    </Stack>
  );
}
