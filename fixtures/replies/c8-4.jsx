export default function App() {
  const [tech, setTech] = useState(85);
  const [biz, setBiz] = useState(90);
  const [price, setPrice] = useState(70);

  const w = { tech: 0.5, biz: 0.3, price: 0.2 };
  const rows = [
    { item: '技术', score: tech, weight: '50%', weighted: (tech * w.tech).toFixed(2) },
    { item: '商务', score: biz, weight: '30%', weighted: (biz * w.biz).toFixed(2) },
    { item: '价格', score: price, weight: '20%', weighted: (price * w.price).toFixed(2) },
  ];
  const total = tech * w.tech + biz * w.biz + price * w.price;

  return (
    <Stack>
      <Section title="各项得分">
        <Slider label="技术得分（权重 50%）" value={tech} onChange={setTech} min={0} max={100} step={1} unit="分" />
        <Slider label="商务得分（权重 30%）" value={biz} onChange={setBiz} min={0} max={100} step={1} unit="分" />
        <Slider label="价格得分（权重 20%）" value={price} onChange={setPrice} min={0} max={100} step={1} unit="分" />
      </Section>
      <Section title="加权结果">
        <Table
          columns={[
            { key: 'item', title: '评分项' },
            { key: 'score', title: '原始得分' },
            { key: 'weight', title: '权重' },
            { key: 'weighted', title: '加权得分' },
          ]}
          rows={rows}
        />
        <Stat label="加权总分" value={total.toFixed(2)} unit="分" />
      </Section>
    </Stack>
  );
}
