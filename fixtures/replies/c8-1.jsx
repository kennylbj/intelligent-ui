export default function App() {
  const [tech, setTech] = useState(85);
  const [biz, setBiz] = useState(90);
  const [price, setPrice] = useState(70);

  const items = [
    { name: '技术', score: tech, weight: 0.5 },
    { name: '商务', score: biz, weight: 0.3 },
    { name: '价格', score: price, weight: 0.2 },
  ];
  const total = items.reduce((s, i) => s + i.score * i.weight, 0);

  const tableRows = items.map(i => ({
    name: i.name,
    score: i.score,
    weight: `${i.weight * 100}%`,
    contribution: +(i.score * i.weight).toFixed(2),
  }));
  tableRows.push({
    name: '合计',
    score: '—',
    weight: '100%',
    contribution: +total.toFixed(2),
  });

  const chartData = items.map(i => ({
    name: i.name,
    contribution: +(i.score * i.weight).toFixed(2),
  }));

  return (
    <Stack>
      <Section title="评分调整">
        <Slider label="技术得分（权重 50%）" value={tech} onChange={setTech} min={0} max={100} step={1} unit="分" />
        <Slider label="商务得分（权重 30%）" value={biz} onChange={setBiz} min={0} max={100} step={1} unit="分" />
        <Slider label="价格得分（权重 20%）" value={price} onChange={setPrice} min={0} max={100} step={1} unit="分" />
        <Stat label="加权总分" value={+total.toFixed(2)} unit="分" />
      </Section>

      <Section title="各项得分贡献">
        <Table
          columns={[
            { key: 'name', title: '评分项' },
            { key: 'score', title: '原始分' },
            { key: 'weight', title: '权重' },
            { key: 'contribution', title: '加权贡献' },
          ]}
          rows={tableRows}
        />
        <Chart type="bar" data={chartData} x="name" y={['contribution']} unit="分" />
      </Section>
    </Stack>
  );
}
