export default function App() {
  const [wTech, setWTech] = useState(50);
  const [wBiz, setWBiz] = useState(30);
  const [wPrice, setWPrice] = useState(20);

  const vendors = [
    { name: "甲", t: 88, b: 76, p: 90 },
    { name: "乙", t: 92, b: 81, p: 78 },
    { name: "丙", t: 80, b: 90, p: 85 },
  ];

  const total = wTech + wBiz + wPrice;
  const ranked = vendors
    .map((v) => ({
      ...v,
      score: total > 0 ? (v.t * wTech + v.b * wBiz + v.p * wPrice) / total : 0,
    }))
    .sort((a, b) => b.score - a.score);

  const rows = ranked.map((v, i) => ({
    rank: total > 0 ? i + 1 : "—",
    name: v.name,
    score: total > 0 ? v.score.toFixed(1) : "—",
    t: v.t,
    b: v.b,
    p: v.p,
  }));

  const columns = [
    { key: "rank", title: "排名" },
    { key: "name", title: "供应商" },
    { key: "score", title: "加权总分" },
    { key: "t", title: "技术" },
    { key: "b", title: "商务" },
    { key: "p", title: "价格" },
  ];

  return (
    <Stack>
      <Section title="权重设置">
        <Slider label="技术权重" value={wTech} onChange={setWTech} min={0} max={100} step={1} unit="%" />
        <Slider label="商务权重" value={wBiz} onChange={setWBiz} min={0} max={100} step={1} unit="%" />
        <Slider label="价格权重" value={wPrice} onChange={setWPrice} min={0} max={100} step={1} unit="%" />
        <Text
          content={
            total === 0
              ? "权重合计为 0%，至少保留一项权重才能计算排名。"
              : total === 100
                ? "权重合计为 100%。"
                : `权重合计为 ${total}%，加权总分按各项权重占比折算（不影响排名次序）。`
          }
          muted
        />
        {total === 0 && <Note tone="warning" text="请至少将一项权重大于 0。" />}
        <Button
          label="恢复默认权重"
          onClick={() => {
            setWTech(50);
            setWBiz(30);
            setWPrice(20);
          }}
        />
      </Section>

      <Section title="加权总分排名">
        <Table columns={columns} rows={rows} />
      </Section>
    </Stack>
  );
}
