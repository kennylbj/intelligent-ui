export default function App() {
  const [wt, setWt] = useState(50);
  const [wb, setWb] = useState(30);
  const [wp, setWp] = useState(20);

  const vendors = [
    { name: '甲', tech: 88, biz: 76, price: 90 },
    { name: '乙', tech: 92, biz: 81, price: 78 },
    { name: '丙', tech: 80, biz: 90, price: 85 },
  ];

  const total = wt + wb + wp;
  const pct = (w) => (total > 0 ? Math.round((w / total) * 1000) / 10 : 0);
  const round1 = (n) => Math.round(n * 10) / 10;

  const rows = vendors
    .map((v) => {
      const score = total > 0 ? (v.tech * wt + v.biz * wb + v.price * wp) / total : 0;
      return {
        name: v.name,
        tech: v.tech,
        biz: v.biz,
        price: v.price,
        wtech: total > 0 ? round1((v.tech * wt) / total) : 0,
        wbiz: total > 0 ? round1((v.biz * wb) / total) : 0,
        wprice: total > 0 ? round1((v.price * wp) / total) : 0,
        score: round1(score),
      };
    })
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ rank: i + 1, ...r }));

  const top = rows[0];

  return (
    <Stack>
      <Section title="权重设置（自动按比例归一化）">
        <Slider label="技术" value={wt} min={0} max={100} step={1} unit="%" onChange={setWt} />
        <Slider label="商务" value={wb} min={0} max={100} step={1} unit="%" onChange={setWb} />
        <Slider label="价格" value={wp} min={0} max={100} step={1} unit="%" onChange={setWp} />
        <Text content={`当前权重合计 ${total}，实际占比：技术 ${pct(wt)}%、商务 ${pct(wb)}%、价格 ${pct(wp)}%`} muted />
        {total === 0 && <Note text="三项权重都为 0，无法计算总分，请至少给一项权重。" tone="error" />}
      </Section>

      <Section title="加权总分">
        <Stat label="当前第一名" value={total > 0 ? `${top.name}（${top.score} 分）` : '—'} tone="success" />
        <Chart type="bar" data={rows.map((r) => ({ name: r.name, score: r.score }))} x="name" y={['score']} unit="分" />
      </Section>

      <Section title="排名列表">
        <Table
          columns={[
            { key: 'rank', title: '排名' },
            { key: 'name', title: '供应商' },
            { key: 'score', title: '加权总分' },
            { key: 'wtech', title: '技术加权' },
            { key: 'wbiz', title: '商务加权' },
            { key: 'wprice', title: '价格加权' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
