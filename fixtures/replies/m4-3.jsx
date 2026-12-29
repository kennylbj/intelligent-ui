export default function App() {
  const init = [
    { x: 215, y: 60 },
    { x: 105, y: 228 },
    { x: 405, y: 228 },
  ];
  const [P, setP] = useState(init);
  const colors = ['var(--ui-accent)', 'var(--ui-warn)', 'var(--ui-good)'];
  const names = ['A', 'B', 'C'];
  const greek = ['α', 'β', 'γ'];

  const clamp = (p) => ({
    x: Math.max(45, Math.min(635, p.x)),
    y: Math.max(45, Math.min(240, p.y)),
  });

  const norm = (V, Q) => {
    const dx = Q.x - V.x, dy = Q.y - V.y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: dx / l, y: dy / l };
  };

  const angleAt = (V, X, Y) => {
    const u = norm(V, X), w = norm(V, Y);
    const c = Math.max(-1, Math.min(1, u.x * w.x + u.y * w.y));
    return (Math.acos(c) * 180) / Math.PI;
  };

  const wedge = (V, X, Y) => {
    const l1 = Math.hypot(X.x - V.x, X.y - V.y);
    const l2 = Math.hypot(Y.x - V.x, Y.y - V.y);
    const r = Math.max(16, Math.min(46, 0.32 * Math.min(l1, l2)));
    const u = norm(V, X), w = norm(V, Y);
    const sweep = u.x * w.y - u.y * w.x > 0 ? 1 : 0;
    const s = { x: V.x + r * u.x, y: V.y + r * u.y };
    const e = { x: V.x + r * w.x, y: V.y + r * w.y };
    const d = `M${V.x},${V.y} L${s.x.toFixed(1)},${s.y.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 ${sweep} ${e.x.toFixed(1)},${e.y.toFixed(1)} Z`;
    let bx = u.x + w.x, by = u.y + w.y;
    let bl = Math.hypot(bx, by);
    if (bl < 0.05) { bx = -u.y; by = u.x; bl = 1; }
    bx /= bl; by /= bl;
    return { d, lx: V.x + (r + 27) * bx, ly: V.y + (r + 27) * by + 5 };
  };

  const [A, B, C] = P;
  const ang = [angleAt(A, B, C), angleAt(B, C, A), angleAt(C, A, B)];
  const sum = ang[0] + ang[1] + ang[2];

  const O = { x: 340, y: 392 }, R = 118;
  const dirAt = (t) => {
    const r = (t * Math.PI) / 180;
    return { x: -Math.cos(r), y: -Math.sin(r) };
  };
  const sectorPath = (t1, t2) => {
    const d1 = dirAt(t1), d2 = dirAt(t2);
    const p1 = { x: O.x + R * d1.x, y: O.y + R * d1.y };
    const p2 = { x: O.x + R * d2.x, y: O.y + R * d2.y };
    return `M${O.x},${O.y} L${p1.x.toFixed(1)},${p1.y.toFixed(1)} A${R},${R} 0 0 1 ${p2.x.toFixed(1)},${p2.y.toFixed(1)} Z`;
  };
  const bounds = [0, ang[0], ang[0] + ang[1], 180];

  return (
    <Stack>
      <svg viewBox="0 0 680 440">
        <rect x={0} y={0} width={680} height={440} rx={12} fill="var(--ui-panel)" />

        <polygon
          points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`}
          fill="var(--ui-soft)"
          stroke="var(--ui-ink)"
          strokeWidth={2}
        />

        {P.map((V, i) => {
          const w = wedge(V, P[(i + 1) % 3], P[(i + 2) % 3]);
          return (
            <g key={i}>
              <path d={w.d} fill={colors[i]} fillOpacity={0.26} stroke={colors[i]} strokeWidth={1.8} />
              <text x={w.lx} y={w.ly} fill={colors[i]} fontSize="15" fontWeight="bold" textAnchor="middle">
                {`${greek[i]} ${ang[i].toFixed(0)}°`}
              </text>
            </g>
          );
        })}

        {P.map((V, i) => (
          <Drag key={i} onMove={(pos) => setP((old) => old.map((v, j) => (j === i ? clamp(pos) : v)))}>
            <circle cx={V.x} cy={V.y} r={13} fill={colors[i]} stroke="var(--ui-panel)" strokeWidth={2.5} />
            <text x={V.x} y={V.y + 5} fill="var(--ui-panel)" fontSize="14" fontWeight="bold" textAnchor="middle">
              {names[i]}
            </text>
          </Drag>
        ))}

        <line x1={O.x - 140} y1={O.y} x2={O.x + 140} y2={O.y} stroke="var(--ui-line)" strokeWidth={2} />

        {ang.map((a, i) => {
          const mid = (bounds[i] + bounds[i + 1]) / 2;
          const d = dirAt(mid);
          return (
            <g key={i}>
              <path d={sectorPath(bounds[i], bounds[i + 1])} fill={colors[i]} fillOpacity={0.3} stroke={colors[i]} strokeWidth={1.8} />
              <text
                x={O.x + 0.62 * R * d.x}
                y={O.y + 0.62 * R * d.y + 5}
                fill={colors[i]}
                fontSize="14"
                fontWeight="bold"
                textAnchor="middle"
              >
                {`${a.toFixed(0)}°`}
              </text>
            </g>
          );
        })}

        <circle cx={O.x} cy={O.y} r={3.5} fill="var(--ui-ink)" />
        <text x={O.x - 150} y={O.y - 10} fill="var(--ui-muted)" fontSize="13" textAnchor="end">三个内角拼起来</text>
        <text x={O.x + 150} y={O.y - 10} fill="var(--ui-muted)" fontSize="13">正好是平角</text>
        <text x={O.x} y={O.y + 30} fill="var(--ui-ink)" fontSize="15" fontWeight="bold" textAnchor="middle">
          {`α + β + γ = ${sum.toFixed(1)}°`}
        </text>
      </svg>

      <Stack row>
        <Button label="重置" onClick={() => setP(init)} />
        <Text muted content="拖动 A、B、C 三个顶点试试" />
      </Stack>
    </Stack>
  );
}
