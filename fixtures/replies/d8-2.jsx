export default function App() {
  const data = [
    { month: '1月', kwh: 32 },
    { month: '2月', kwh: 28 },
    { month: '3月', kwh: 30 },
    { month: '4月', kwh: 27 },
    { month: '5月', kwh: 29 },
    { month: '6月', kwh: 36 },
    { month: '7月', kwh: 45 },
    { month: '8月', kwh: 47 },
    { month: '9月', kwh: 38 },
    { month: '10月', kwh: 31 },
    { month: '11月', kwh: 30 },
    { month: '12月', kwh: 34 },
  ];
  const [threshold, setThreshold] = useState(35);

  const total = data.reduce((s, d) => s + d.kwh, 0);
  const avg = total / data.length;
  const peak = data.reduce((a, b) => (b.kwh > a.kwh ? b : a));
  const low = data.reduce((a, b) => (b.kwh < a.kwh ? b : a));
  const above = data.filter((d) => d.kwh > threshold);

  const rows = data.map((d) => ({
    month: d.month,
    kwh: d.kwh,
    diff: (d.kwh - avg).toFixed(1),
    share: ((d.kwh / total) * 100).toFixed(1) + '%',
  }));

  return (
    <Stack>
      <Section title="全年用电概况">
        <Stack row>
          <Stat label="全年合计" value={total} unit="万度" />
          <Stat label="最高月份" value={peak.month} unit={peak.kwh + ' 万度'} tone="warning" />
          <Stat label="最低月份" value={low.month} unit={low.kwh + ' 万度'} />
          <Stat label="月均" value={avg.toFixed(1)} unit="万度" />
        </Stack>
      </Section>

      <Section title="各月用电量">
        <Chart type="bar" data={data} x="month" y={['kwh']} unit="万度" />
        <Text content={`峰值 ${peak.month} ${peak.kwh} 万度，约为月均的 ${(peak.kwh / avg).toFixed(2)} 倍。`} muted />
      </Section>

      <Section title="阈值筛选">
        <Slider label="高于该用电量（万度）" value={threshold} onChange={setThreshold} min={27} max={47} step={1} unit="万度" />
        <Text content={above.length ? `超过 ${threshold} 万度的月份：${above.map((d) => d.month).join('、')}（共 ${above.length} 个月）` : `没有月份超过 ${threshold} 万度`} />
      </Section>

      <Section title="明细">
        <Table
          columns={[
            { key: 'month', title: '月份' },
            { key: 'kwh', title: '用电量（万度）' },
            { key: 'diff', title: '较月均（万度）' },
            { key: 'share', title: '占全年' },
          ]}
          rows={rows}
        />
      </Section>
    </Stack>
  );
}
