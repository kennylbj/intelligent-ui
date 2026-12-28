const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const COLORS = { A: '#1677ff', B: '#fa8c16', C: '#52c41a' };

function angleAt(P, Q, R) {
  const ux = Q.x - P.x, uy = Q.y - P.y;
  const vx = R.x - P.x, vy = R.y - P.y;
  const c = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
  return Math.acos(Math.max(-1, Math.min(1, c)));
}

function vertexWedge(P, Q, R, rad) {
  const a1 = Math.atan2(Q.y - P.y, Q.x - P.x);
  const a2 = Math.atan2(R.y - P.y, R.x - P.x);
  let d = a2 - a1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  const sx = P.x + rad * Math.cos(a1), sy = P.y + rad * Math.sin(a1);
  const ex = P.x + rad * Math.cos(a1 + d), ey = P.y + rad * Math.sin(a1 + d);
  const sweep = d > 0 ? 1 : 0;
  return {
    path: `M ${P.x} ${P.y} L ${sx} ${sy} A ${rad} ${rad} 0 0 ${sweep} ${ex} ${ey} Z`,
    lx: P.x + (rad + 22) * Math.cos(a1 + d / 2),
    ly: P.y + (rad + 22) * Math.sin(a1 + d / 2),
  };
}

function fanWedge(P, t1, t2, rad) {
  const x1 = P.x + rad * Math.cos(t1), y1 = P.y - rad * Math.sin(t1);
  const x2 = P.x + rad * Math.cos(t2), y2 = P.y - rad * Math.sin(t2);
  return `M ${P.x} ${P.y} L ${x1} ${y1} A ${rad} ${rad} 0 0 0 ${x2} ${y2} Z`;
}

export default function App() {
  const [pts, setPts] = useState({
    A: { x: 340, y: 66 },
    B: { x: 175, y: 262 },
    C: { x: 512, y: 262 },
  });

  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

  const move = (k, x, y) => {
    const np = { ...pts, [k]: { x: clamp(x, 34, 646), y: clamp(y, 32, 284) } };
    const area = Math.abs(
      (np.B.x - np.A.x) * (np.C.y - np.A.y) - (np.C.x - np.A.x) * (np.B.y - np.A.y)
    ) / 2;
    if (area < 1600) return;
    setPts(np);
  };

  const angA = angleAt(pts.A, pts.B, pts.C);
  const angB = angleAt(pts.B, pts.A, pts.C);

  const a1 = Math.round(angA * 1800 / Math.PI) / 10;
  const b1 = Math.round(angB * 1800 / Math.PI) / 10;
  const c1 = Math.round((180 - a1 - b1) * 10) / 10;

  const radA = clamp(0.42 * Math.min(dist(pts.A, pts.B), dist(pts.A, pts.C)), 18, 46);
  const radB = clamp(0.42 * Math.min(dist(pts.B, pts.A), dist(pts.B, pts.C)), 18, 46);
  const radC = clamp(0.42 * Math.min(dist(pts.C, pts.A), dist(pts.C, pts.B)), 18, 46);

  const wA = vertexWedge(pts.A, pts.B, pts.C, radA);
  const wB = vertexWedge(pts.B, pts.C, pts.A, radB);
  const wC = vertexWedge(pts.C, pts.A, pts.B, radC);

  const cx = (pts.A.x + pts.B.x + pts.C.x) / 3;
  const cy = (pts.A.y + pts.B.y + pts.C.y) / 3;
  const namePos = (p) => {
    const vx = p.x - cx, vy = p.y - cy, L = Math.hypot(vx, vy) || 1;
    return {
      x: clamp(p.x + (vx / L) * 26, 24, 656),
      y: clamp(p.y + (vy / L) * 26, 30, 288),
    };
  };

  const P0 = { x: 340, y: 492 };
  const R0 = 108;
  const fans = [
    { k: 'A', t1: 0, t2: angA, v: a1 },
    { k: 'B', t1: angA, t2: angA + angB, v: b1 },
    { k: 'C', t1: angA + angB, t2: Math.PI, v: c1 },
  ];

  return (
    <Stack>
      <svg viewBox="0 0 680 520" width="100%">
        <rect x={0} y={0} width={680} height={520} fill="#ffffff" />
        <rect x={8} y={8} width={664} height={292} rx={14} fill="#f4f8ff" />
        <text x={660} y={32} textAnchor="end" fontSize={13} fill="#8a94a6">
          拖动彩色圆点改变三角形
        </text>

        <polygon
          points={`${pts.A.x},${pts.A.y} ${pts.B.x},${pts.B.y} ${pts.C.x},${pts.C.y}`}
          fill="#ffffff"
          stroke="#3d4a5c"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        <path d={wA.path} fill={COLORS.A} fillOpacity={0.16} stroke={COLORS.A} strokeWidth={2.5} />
        <path d={wB.path} fill={COLORS.B} fillOpacity={0.16} stroke={COLORS.B} strokeWidth={2.5} />
        <path d={wC.path} fill={COLORS.C} fillOpacity={0.16} stroke={COLORS.C} strokeWidth={2.5} />

        <text x={wA.lx} y={wA.ly + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={COLORS.A}>
          {a1.toFixed(1)}°
        </text>
        <text x={wB.lx} y={wB.ly + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={COLORS.B}>
          {b1.toFixed(1)}°
        </text>
        <text x={wC.lx} y={wC.ly + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={COLORS.C}>
          {c1.toFixed(1)}°
        </text>

        {['A', 'B', 'C'].map((k) => {
          const np = namePos(pts[k]);
          return (
            <text key={'n' + k} x={np.x} y={np.y + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={COLORS[k]}>
              {k}
            </text>
          );
        })}

        {['A', 'B', 'C'].map((k) => (
          <Drag key={k} onMove={({ x, y }) => move(k, x, y)}>
            <g>
              <circle cx={pts[k].x} cy={pts[k].y} r={19} fill={COLORS[k]} fillOpacity={0.16} />
              <circle cx={pts[k].x} cy={pts[k].y} r={8} fill={COLORS[k]} stroke="#ffffff" strokeWidth={2} />
            </g>
          </Drag>
        ))}

        <text x={340} y={330} textAnchor="middle" fontSize={14} fill="#5b6472">
          把三个内角拼在一起
        </text>

        <rect x={8} y={342} width={664} height={170} rx={14} fill="#fff9ee" />

        <line x1={P0.x - R0 - 26} y1={P0.y} x2={P0.x + R0 + 26} y2={P0.y} stroke="#c9b083" strokeWidth={3} strokeLinecap="round" />

        {fans.map((f) => (
          <line
            key={'r' + f.k}
            x1={P0.x}
            y1={P0.y}
            x2={P0.x + (R0 + 16) * Math.cos(f.t1)}
            y2={P0.y - (R0 + 16) * Math.sin(f.t1)}
            stroke="#c9b083"
            strokeWidth={1.5}
          />
        ))}

        {fans.map((f) => (
          <path
            key={'w' + f.k}
            d={fanWedge(P0, f.t1, f.t2, R0)}
            fill={COLORS[f.k]}
            fillOpacity={0.2}
            stroke={COLORS[f.k]}
            strokeWidth={2.5}
          />
        ))}

        {fans.map((f) => {
          const mid = (f.t1 + f.t2) / 2;
          return (
            <text
              key={'t' + f.k}
              x={P0.x + 62 * Math.cos(mid)}
              y={P0.y - 62 * Math.sin(mid) + 5}
              textAnchor="middle"
              fontSize={15}
              fontWeight={700}
              fill={COLORS[f.k]}
            >
              {f.v.toFixed(1)}°
            </text>
          );
        })}

        <circle cx={P0.x} cy={P0.y} r={5} fill="#c9b083" />
        <text x={340} y={368} textAnchor="middle" fontSize={14} fontWeight={700} fill="#8a6d3b">
          ∠A + ∠B + ∠C = 180.0°（一个平角）
        </text>
      </svg>

      <Stack row>
        <Button label="重置三角形" onClick={() => setPts({ A: { x: 340, y: 66 }, B: { x: 175, y: 262 }, C: { x: 512, y: 262 } })} primary />
      </Stack>

      <Note
        text="三角形的三个内角按顺序拼在一起，恰好填满一个平角（180°）。拖动顶点时，某一个角变大，另外两个角就会相应变小，总和始终不变。"
        tone="info"
      />
    </Stack>
  );
}
