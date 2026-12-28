export default function App() {
  const W = 680, H = 420;
  const [P, setP] = useState({ A: { x: 340, y: 80 }, B: { x: 180, y: 320 }, C: { x: 500, y: 320 } });
  const [showLine, setShowLine] = useState(true);

  const { A, B, C } = P;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const area2 = (p) => Math.abs((p.B.x - p.A.x) * (p.C.y - p.A.y) - (p.C.x - p.A.x) * (p.B.y - p.A.y));

  const move = (k) => ({ x, y }) => {
    const nx = clamp(x, 45, W - 45), ny = clamp(y, 45, H - 60);
    setP((p) => {
      const np = { ...p, [k]: { x: nx, y: ny } };
      return area2(np) < 3000 ? p : np;
    });
  };

  const angleAt = (V, Q, R) => {
    const ux = Q.x - V.x, uy = Q.y - V.y, vx = R.x - V.x, vy = R.y - V.y;
    const c = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
    return Math.acos(Math.max(-1, Math.min(1, c)));
  };
  const at = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
  const norm = (d) => { while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI; return d; };
  const arcD = (c, r, a1, a2) => {
    const d = norm(a2 - a1);
    const x1 = c.x + r * Math.cos(a1), y1 = c.y + r * Math.sin(a1);
    const x2 = c.x + r * Math.cos(a2), y2 = c.y + r * Math.sin(a2);
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 ${d > 0 ? 1 : 0} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };
  const lab = (c, r, a1, a2) => {
    const m = a1 + norm(a2 - a1) / 2;
    return { x: c.x + r * Math.cos(m), y: c.y + r * Math.sin(m) };
  };

  const deg = (r) => r * 180 / Math.PI;
  const aA = angleAt(A, B, C), aB = angleAt(B, A, C), aC = angleAt(C, A, B);
  const aAB = at(A, B), aAC = at(A, C);
  const aBA = at(B, A), aBC = at(B, C);
  const aCA = at(C, A), aCB = at(C, B);
  const bl = Math.hypot(C.x - B.x, C.y - B.y) || 1;
  const dx = (C.x - B.x) / bl, dy = (C.y - B.y) / bl;
  const aBack = Math.atan2(-dy, -dx), aFwd = Math.atan2(dy, dx);

  const colA = '#1677ff', colB = '#f59e0b', colC = '#10b981';
  const tx = (x) => clamp(x, 26, W - 26), ty = (y) => clamp(y, 16, 404);
  const lA = lab(A, 66, aAB, aAC), lB = lab(B, 56, aBA, aBC), lC = lab(C, 56, aCA, aCB);
  const lAb = lab(A, 66, aBack, aAB), lAc = lab(A, 66, aAC, aFwd);

  const Txt = ({ p, t, c }) => (
    <text x={tx(p.x)} y={ty(p.y)} fontSize={14} fontWeight={600} fill={c} textAnchor="middle" dominantBaseline="middle" stroke="#f7faff" strokeWidth={3} paintOrder="stroke">{t}</text>
  );
  const Handle = ({ p, k, c }) => (
    <Drag onMove={move(k)}>
      <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
      <circle cx={p.x} cy={p.y} r={11} fill="#ffffff" stroke={c} strokeWidth={3} />
      <text x={p.x} y={p.y} fontSize={12} fontWeight={700} fill={c} textAnchor="middle" dominantBaseline="middle">{k}</text>
    </Drag>
  );

  return (
    <Stack>
      <svg viewBox="0 0 680 420">
        <rect x={0} y={0} width={680} height={420} fill="#f7faff" />

        {showLine && (
          <line x1={A.x - 320 * dx} y1={A.y - 320 * dy} x2={A.x + 320 * dx} y2={A.y + 320 * dy}
            stroke="#94a3b8" strokeWidth={2} strokeDasharray="8 7" />
        )}

        <polygon points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`}
          fill="#1677ff" fillOpacity={0.08} stroke="#1677ff" strokeWidth={3} strokeLinejoin="round" />

        <path d={arcD(B, 36, aBA, aBC)} fill="none" stroke={colB} strokeWidth={4} />
        <path d={arcD(C, 36, aCA, aCB)} fill="none" stroke={colC} strokeWidth={4} />
        <path d={arcD(A, 46, aAB, aAC)} fill="none" stroke={colA} strokeWidth={4} />

        {showLine && (
          <>
            <path d={arcD(A, 46, aBack, aAB)} fill="none" stroke={colB} strokeWidth={4} />
            <path d={arcD(A, 46, aAC, aFwd)} fill="none" stroke={colC} strokeWidth={4} />
            <Txt p={lAb} t={deg(aB).toFixed(1) + '°'} c={colB} />
            <Txt p={lAc} t={deg(aC).toFixed(1) + '°'} c={colC} />
          </>
        )}

        <Txt p={lA} t={deg(aA).toFixed(1) + '°'} c={colA} />
        <Txt p={lB} t={deg(aB).toFixed(1) + '°'} c={colB} />
        <Txt p={lC} t={deg(aC).toFixed(1) + '°'} c={colC} />

        <Handle p={A} k="A" c={colA} />
        <Handle p={B} k="B" c="#b45309" />
        <Handle p={C} k="C" c="#047857" />

        <text x={340} y={396} fontSize={16} fontWeight={600} fill="#334155" textAnchor="middle">
          ∠B + ∠A + ∠C = 180°
        </text>
      </svg>

      <Stack row>
        <Switch label="显示平行辅助线" value={showLine} onChange={setShowLine} />
        <Button label="复位" onClick={() => setP({ A: { x: 340, y: 80 }, B: { x: 180, y: 320 }, C: { x: 500, y: 320 } })} />
      </Stack>

      <Section title="三个内角">
        <Stack row>
          <Stat label="∠A" value={deg(aA).toFixed(1)} unit="°" />
          <Stat label="∠B" value={deg(aB).toFixed(1)} unit="°" />
          <Stat label="∠C" value={deg(aC).toFixed(1)} unit="°" />
          <Stat label="和" value={deg(aA + aB + aC).toFixed(1)} unit="°" tone="success" />
        </Stack>
      </Section>

      <Note text="过顶点 A 作 BC 的平行线：直线与 AB、AC 形成的内错角分别等于 ∠B 和 ∠C，于是 ∠B、∠A、∠C 三块在 A 处拼成一条直线，即平角 180°。" tone="info" />
    </Stack>
  );
}
