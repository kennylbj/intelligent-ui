export default function App() {
  const [tech, setTech] = useState(50);
  const [biz, setBiz] = useState(30);
  const [price, setPrice] = useState(20);

  const suppliers = [
    { name: '甲', tech: 88, biz: 76, price: 90 },
    { name: '乙', tech: 92, biz: 81, price: 78 },
    { name: '丙', tech: 80, biz: 90, price: 85 },
  ];

  const sum = tech + biz + price;
  const rows = suppliers
    .map(s => ({
      ...s,
      total: sum > 0 ? (s.tech * tech + s.biz * biz + s.price * price) / sum : 0,
    }))
    .sort((a, b) => b.total - a.total)
    .map((s, i) => ({
      rank: i + 1,
      name: s.name,
      技术: s.tech,
      商务: s.biz,
      价格: s.price,
      总分: Math.round(s.total * 100) / 100,
    }));

  const pct = v => (sum > 0 ? Math.round((v / sum) * 1000) / 10 : 0);

  const columns = [
    { key: 'rank', title: '排名' },
    { key: 'name', title: '供应商' },
    { key: '技术', title: '技术' },
    { key: '商务', title: '商务' },
    { key: '价格', title: '价格' },
    { key: '总分', title: '加权总分' },
  ];

  return (
    <Stack>
      <Section title="权重设置（按三项之和归一化）">
        <Slider label="技术" value={tech} onChange={setTech} min={0} max={100} step={1} unit="%" />
        <Slider label="商务" value={biz} onChange={setBiz} min={0} max={100} step={1} unit="%" />
        <Slider label="价格" value={price} onChange={setPrice} min={0} max={100} step={1} unit="%" />
        <Text muted content={`实际占比：技术 ${pct(tech)}% · 商务 ${pct(biz)}% · 价格 ${pct(price)}%`} />
        <Button label="恢复默认权重" onClick={() => { setTech(50); setBiz(30); setPrice(20); }} />
      </Section>

      {sum === 0
        ? <Note tone="error" text="三项权重合计为 0，无法计算加权总分，请至少给一项分配权重。" />
        : sum !== 100
          ? <Note tone="warning" text={`权重合计为 ${sum}，已按比例折算为百分比后计算。`} />
          : null}

      <Section title="排名结果">
        <Stat label="当前第一名" value={sum > 0 ? `${rows[0].name}（${rows[0].总分.toFixed(2)} 分）` : '—'} />
        <Table columns={columns} rows={rows} />
      </Section>
    </Stack>
  );
}
