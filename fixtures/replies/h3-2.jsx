export default function App() {
  const [wt, setWt] = useState(50);
  const [wb, setWb] = useState(30);
  const [wp, setWp] = useState(20);
  const total = wt + wb + wp;

  const vendors = [
    { name: '甲', tech: 88, biz: 76, price: 90 },
    { name: '乙', tech: 92, biz: 81, price: 78 },
    { name: '丙', tech: 80, biz: 90, price: 85 },
  ];

  const ranked = vendors
    .map(v => ({
      ...v,
      score: total > 0 ? (v.tech * wt + v.biz * wb + v.price * wp) / total : 0,
    }))
    .sort((a, b) => b.score - a.score);

  const rows = ranked.map((v, i) => ({
    rank: i + 1,
    name: v.name,
    tech: v.tech,
    biz: v.biz,
    price: v.price,
    score: v.score.toFixed(2),
  }));

  const columns = [
    { key: 'rank', title: '排名' },
    { key: 'name', title: '供应商' },
    { key: 'tech', title: '技术' },
    { key: 'biz', title: '商务' },
    { key: 'price', title: '价格' },
    { key: 'score', title: '加权总分' },
  ];

  const chartData = ranked.map(v => ({
    name: v.name,
    score: Number(v.score.toFixed(2)),
  }));

  const reset = () => {
    setWt(50);
    setWb(30);
    setWp(20);
  };

  return (
    <Stack>
      <Section title="权重设置">
        <Slider label="技术权重" value={wt} onChange={setWt} min={0} max={100} step={5} unit="%" />
        <Slider label="商务权重" value={wb} onChange={setWb} min={0} max={100} step={5} unit="%" />
        <Slider label="价格权重" value={wp} onChange={setWp} min={0} max={100} step={5} unit="%" />
        <Text content={`权重合计 ${total}%`} muted />
        <Button label="重置为 50 / 30 / 20" onClick={reset} />
      </Section>

      <Section title="排名（加权总分从高到低）">
        <Table columns={columns} rows={rows} />
        {total === 0 && (
          <Note tone="warning" text="三项权重都为 0，请至少设置一项。" />
        )}
        {total > 0 && total !== 100 && (
          <Note tone="info" text={`权重合计 ${total}%，已按各项权重占比归一化计算总分。`} />
        )}
      </Section>

      <Chart type="bar" data={chartData} x="name" y={['score']} unit="分" />
    </Stack>
  );
}
