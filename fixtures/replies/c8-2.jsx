export default function App() {
  const [tech, setTech] = useState(85);
  const [biz, setBiz] = useState(90);
  const [price, setPrice] = useState(70);

  const wt = 0.5, wb = 0.3, wp = 0.2;
  const cTech = tech * wt;
  const cBiz = biz * wb;
  const cPrice = price * wp;
  const total = cTech + cBiz + cPrice;

  const r2 = (n) => Number(n.toFixed(2));

  const rows = [
    { item: '技术', score: tech, weight: '50%', contrib: r2(cTech) },
    { item: '商务', score: biz, weight: '30%', contrib: r2(cBiz) },
    { item: '价格', score: price, weight: '20%', contrib: r2(cPrice) }
  ];

  return (
    <Stack>
      <Section title="各项得分（0–100）">
        <Slider label="技术得分" value={tech} onChange={setTech} min={0} max={100} step={0.5} unit="分" />
        <Slider label="商务得分" value={biz} onChange={setBiz} min={0} max={100} step={0.5} unit="分" />
        <Slider label="价格得分" value={price} onChange={setPrice} min={0} max={100} step={0.5} unit="分" />
      </Section>

      <Section title="加权结果">
        <Stat label="加权总分" value={total.toFixed(2)} unit="分" tone={total >= 80 ? 'success' : total >= 60 ? 'warning' : 'danger'} />
        <Table
          columns={[
            { key: 'item', title: '评分项' },
            { key: 'score', title: '原始得分' },
            { key: 'weight', title: '权重' },
            { key: 'contrib', title: '加权贡献' }
          ]}
          rows={rows}
        />
        <Text content={`公式：${tech}×50% + ${biz}×30% + ${price}×20% = ${total.toFixed(2)} 分`} muted />
      </Section>

      <Chart
        type="bar"
        data={rows.map((r) => ({ name: r.item, contrib: r.contrib }))}
        x="name"
        y={['contrib']}
        unit="分"
      />

      <Note
        text={total >= 80 ? '总分 80 分及以上，表现良好。' : total >= 60 ? '总分在 60–80 分之间，仍有提升空间。' : '总分低于 60 分，建议重点复核各项打分。'}
        tone={total >= 80 ? 'success' : total >= 60 ? 'warning' : 'error'}
      />
    </Stack>
  );
}
