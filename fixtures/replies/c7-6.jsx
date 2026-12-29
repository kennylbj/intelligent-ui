export default function App() {
  const [n, setN] = useState(12);
  const [rate, setRate] = useState(80);
  const [hours, setHours] = useState(2);

  const total = n * rate * hours;
  const fmt = (v) => {
    const s = Math.round(v * 10) / 10;
    const p = String(s).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return p.join('.');
  };

  const r = n > 20 ? 7 : 9;
  const people = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return {
      x: 340 + 150 * Math.cos(a),
      y: 150 + 58 * Math.sin(a),
    };
  });

  const handA = -Math.PI / 2 + (hours / 12) * 2 * Math.PI;

  return (
    <Stack>
      <svg viewBox="0 0 680 250">
        <rect x={0} y={0} width={680} height={250} fill="var(--ui-panel)" />

        <text x={40} y={52} fontSize={30} fontWeight="bold" fill="var(--ui-ink)">
          ¥{fmt(total)}
        </text>
        <text x={40} y={78} fontSize={14} fill="var(--ui-muted)">
          {n} 人 × {rate} 元/时 × {hours} 小时
        </text>

        <circle cx={612} cy={56} r={34} fill="var(--ui-panel)" stroke="var(--ui-line)" strokeWidth={2} />
        <line x1={612} y1={26} x2={612} y2={32} stroke="var(--ui-muted)" strokeWidth={2} />
        <line x1={642} y1={56} x2={636} y2={56} stroke="var(--ui-muted)" strokeWidth={2} />
        <line x1={612} y1={86} x2={612} y2={80} stroke="var(--ui-muted)" strokeWidth={2} />
        <line x1={582} y1={56} x2={588} y2={56} stroke="var(--ui-muted)" strokeWidth={2} />
        <line
          x1={612}
          y1={56}
          x2={612 + 24 * Math.cos(handA)}
          y2={56 + 24 * Math.sin(handA)}
          stroke="var(--ui-accent)"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle cx={612} cy={56} r={3} fill="var(--ui-ink)" />
        <text x={612} y={108} fontSize={12} textAnchor="middle" fill="var(--ui-muted)">
          会议时长
        </text>

        <ellipse cx={340} cy={150} rx={150} ry={58} fill="var(--ui-soft)" stroke="var(--ui-line)" strokeWidth={2} />

        {people.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={r} fill="var(--ui-accent)" />
        ))}
      </svg>

      <Stack row>
        <Slider label="参会人数" value={n} min={1} max={30} step={1} unit="人" onChange={setN} />
        <Slider label="人均时薪" value={rate} min={20} max={300} step={5} unit="元/时" onChange={setRate} />
        <Slider label="会议时长" value={hours} min={0.5} max={8} step={0.5} unit="小时" onChange={setHours} />
      </Stack>
    </Stack>
  );
}
