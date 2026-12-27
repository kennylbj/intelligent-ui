const SUPPLIERS = [
  { name: '甲', tech: 88, biz: 76, price: 90 },
  { name: '乙', tech: 92, biz: 81, price: 78 },
  { name: '丙', tech: 80, biz: 90, price: 85 },
];

export default function App() {
  const [wTech, setWTech] = useState(50);
  const [wBiz, setWBiz] = useState(30);
  const [wPrice, setWPrice] = useState(20);
  const wSum = wTech + wBiz + wPrice;

  const scored = SUPPLIERS.map(s => {
    const raw = wSum > 0 ? (s.tech * wTech + s.biz * wBiz + s.price * wPrice) / wSum : 0;
    return { ...s, score: Math.round(raw * 100) / 100 };
  }).sort((a, b) => b.score - a.score);

  const rows = scored.map((s, i) => ({
    排名: i + 1,
    供应商: s.name,
    加权总分: s.score.toFixed(2),
    技术: s.tech,
    商务: s.biz,
    价格: s.price,
  }));
  const chartData = scored.map(s => ({ 名称: s.name, 总分: s.score }));
  const top = scored[0];
  const reset = () => { setWTech(50); setWBiz(30); setWPrice(20); };

  return (
    <Stack>
      <Section title="权重设置">
        <Slider label="技术权重" value={wTech} onChange={setWTech} min={0} max={100} step={1} unit="%" />
        <Slider label="商务权重" value={wBiz} onChange={setWBiz} min={0} max={100} step={1} unit="%" />
        <Slider label="价格权重" value={wPrice} onChange={setWPrice} min={0} max={100} step={1} unit="%" />
        <Text
          content={`权重合计 ${wSum}%${wSum === 100 ? '，按 100% 直接加权' : '，合计不为 100 时按权重之和自动归一化'}`}
          muted
        />
        <Button label="重置为默认 50 / 30 / 20" onClick={reset} />
      </Section>

      {wSum > 0 && (
        <>
          <Section title="排名（加权总分从高到低）">
            <Table
              columns={[
                { key: '排名', title: '排名' },
                { key: '供应商', title: '供应商' },
                { key: '加权总分', title: '加权总分' },
                { key: '技术', title: '技术' },
                { key: '商务', title: '商务' },
                { key: '价格', title: '价格' },
              ]}
              rows={rows}
            />
            <Note text={`当前第一名：${top.name}，加权总分 ${top.score.toFixed(2)} 分`} tone="success" />
          </Section>

          <Chart type="bar" data={chartData} x="名称" y={['总分']} unit="分" />
        </>
      )}

      {wSum === 0 && (
        <Note text="三项权重均为 0，无法计算总分，请至少保留一项大于 0。" tone="warning" />
      )}
    </Stack>
  );
}
