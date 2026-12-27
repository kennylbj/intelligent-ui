export default function App() {
  const [tw, setTw] = useState(50);
  const [bw, setBw] = useState(30);
  const [pw, setPw] = useState(20);
  const sum = tw + bw + pw;
  const vendors = [
    { name: '甲', tech: 88, biz: 76, price: 90 },
    { name: '乙', tech: 92, biz: 81, price: 78 },
    { name: '丙', tech: 80, biz: 90, price: 85 },
  ];
  const ranked = vendors
    .map(v => ({
      ...v,
      total: sum > 0 ? (v.tech * tw + v.biz * bw + v.price * pw) / sum : 0,
    }))
    .sort((a, b) => b.total - a.total);
  const rows = ranked.map((v, i) => ({
    rank: i + 1,
    name: v.name,
    tech: v.tech,
    biz: v.biz,
    price: v.price,
    total: Number(v.total.toFixed(2)),
  }));
  const chartData = ranked.map(v => ({
    name: v.name,
    total: Number(v.total.toFixed(2)),
  }));
  return (
    <Stack>
      <Section title="评分权重（可调，合计自动归一化）">
        <Slider label="技术权重" value={tw} onChange={setTw} min={0} max={100} unit="%" />
        <Slider label="商务权重" value={bw} onChange={setBw} min={0} max={100} unit="%" />
        <Slider label="价格权重" value={pw} onChange={setPw} min={0} max={100} unit="%" />
        <Stack direction="row">
          <Stat label="权重合计" value={sum} unit="%" tone={sum === 100 ? 'success' : 'warning'} />
          <Stat label="技术实际占比" value={sum > 0 ? (tw / sum * 100).toFixed(1) : '0'} unit="%" />
          <Stat label="商务实际占比" value={sum > 0 ? (bw / sum * 100).toFixed(1) : '0'} unit="%" />
          <Stat label="价格实际占比" value={sum > 0 ? (pw / sum * 100).toFixed(1) : '0'} unit="%" />
        </Stack>
        {sum !== 100 && <Note text="权重合计不等于 100，已按实际比例折算" tone="warning" />}
        {sum === 0 && <Note text="权重全为 0，无法计算总分" tone="error" />}
        <Button label="恢复默认 50/30/20" onClick={() => { setTw(50); setBw(30); setPw(20); }} />
      </Section>
      <Section title="排名（按加权总分从高到低）">
        <Table
          rows={rows}
          columns={[
            { key: 'rank', title: '排名' },
            { key: 'name', title: '供应商' },
            { key: 'tech', title: '技术' },
            { key: 'biz', title: '商务' },
            { key: 'price', title: '价格' },
            { key: 'total', title: '加权总分' },
          ]}
        />
      </Section>
      <Chart type="bar" data={chartData} x="name" y={['total']} unit="分" />
    </Stack>
  );
}
