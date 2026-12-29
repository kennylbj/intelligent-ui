export default function App() {
  const CX = 340, AY = 200;
  const [objX, setObjX] = useState(210);
  const [objH, setObjH] = useState(80);
  const [f, setF] = useState(90);

  const u = CX - objX;
  const nearF = Math.abs(u - f) < 1.5;
  const v = nearF ? Infinity : (u * f) / (u - f);
  const m = nearF ? Infinity : -v / u;
  const hi = nearF ? 0 : m * objH;
  const imgX = CX + v;
  const imgTipY = AY - hi;

  const P1 = { x: objX, y: AY - objH };
  const Q1 = { x: CX, y: AY - objH };

  let d1x, d1y;
  if (nearF) { d1x = f; d1y = objH; }
  else {
    d1x = imgX - CX;
    d1y = imgTipY - Q1.y;
    if (d1x < 0) { d1x = -d1x; d1y = -d1y; }
  }
  const L1 = Math.hypot(d1x, d1y) || 1;
  const ray1End = { x: Q1.x + (d1x / L1) * 600, y: Q1.y + (d1y / L1) * 600 };

  const d2x = CX - P1.x, d2y = AY - P1.y;
  const L2 = Math.hypot(d2x, d2y) || 1;
  const ray2End = { x: P1.x + (d2x / L2) * 700, y: P1.y + (d2y / L2) * 700 };

  const imgDir = imgTipY > AY ? 1 : -1;
  const objTipY = AY - objH;

  const magTxt = Math.abs(m).toFixed(2);
  let note, tone;
  if (nearF) {
    note = 'No image is formed: the object sits at the focal point, so the refracted rays leave the lens parallel.';
    tone = 'warning';
  } else if (v > 0) {
    const size = Math.abs(m) > 1.02 ? 'larger' : Math.abs(m) < 0.98 ? 'smaller' : 'the same size';
    note = `Real, inverted image ${size} than the object, formed on the far side of the lens (|m| = ${magTxt}).`;
    tone = 'success';
  } else {
    note = `Virtual, upright, magnified image on the same side as the object, where the dashed backward extensions meet (|m| = ${magTxt}).`;
    tone = 'info';
  }

  return (
    <Stack>
      <svg viewBox="0 0 680 400">
        <defs>
          <clipPath id="plot"><rect x="0" y="0" width="680" height="400" /></clipPath>
        </defs>
        <rect x="0" y="0" width="680" height="400" fill="var(--ui-panel)" />
        <g clipPath="url(#plot)">
          <line x1="0" y1="200" x2="680" y2="200" stroke="var(--ui-line)" strokeWidth="1.5" />
          <circle cx={CX - f} cy="200" r="4" fill="var(--ui-ink)" />
          <circle cx={CX + f} cy="200" r="4" fill="var(--ui-ink)" />
          <text x={CX - f} y="222" fontSize="12" textAnchor="middle" fill="var(--ui-muted)">F</text>
          <text x={CX + f} y="222" fontSize="12" textAnchor="middle" fill="var(--ui-muted)">F′</text>

          <line x1={P1.x} y1={P1.y} x2={Q1.x} y2={Q1.y} stroke="var(--ui-muted)" strokeWidth="1.5" />
          <line x1={Q1.x} y1={Q1.y} x2={ray1End.x} y2={ray1End.y} stroke="var(--ui-muted)" strokeWidth="1.5" />
          <line x1={P1.x} y1={P1.y} x2={ray2End.x} y2={ray2End.y} stroke="var(--ui-muted)" strokeWidth="1.5" />

          {!nearF && v < 0 && (
            <>
              <line x1={imgX} y1={imgTipY} x2={Q1.x} y2={Q1.y} stroke="var(--ui-muted)" strokeWidth="1.2" strokeDasharray="6 5" />
              <line x1={imgX} y1={imgTipY} x2={CX} y2="200" stroke="var(--ui-muted)" strokeWidth="1.2" strokeDasharray="6 5" />
            </>
          )}

          <ellipse cx="340" cy="200" rx="13" ry="105" fill="var(--ui-soft)" stroke="var(--ui-ink)" strokeWidth="2" />
          <polygon points="340,82 333,98 347,98" fill="var(--ui-ink)" />
          <polygon points="340,318 333,302 347,302" fill="var(--ui-ink)" />

          {!nearF && (
            <>
              <line x1={imgX} y1="200" x2={imgX} y2={imgTipY} stroke="var(--ui-warn)" strokeWidth="3" />
              <polygon
                points={`${imgX},${imgTipY} ${imgX - 6},${imgTipY - imgDir * 12} ${imgX + 6},${imgTipY - imgDir * 12}`}
                fill="var(--ui-warn)"
              />
            </>
          )}

          <line x1={objX} y1="200" x2={objX} y2={objTipY} stroke="var(--ui-accent)" strokeWidth="3" />
          <polygon points={`${objX},${objTipY} ${objX - 6},${objTipY + 12} ${objX + 6},${objTipY + 12}`} fill="var(--ui-accent)" />

          <Drag onMove={({ x, y }) => {
            setObjX(Math.max(20, Math.min(330, x)));
            setObjH(Math.max(15, Math.min(150, 200 - y)));
          }}>
            <circle cx={objX} cy={objTipY} r="13" fill="none" pointerEvents="all" stroke="var(--ui-accent)" strokeWidth="1.5" strokeDasharray="4 4" />
          </Drag>
        </g>
      </svg>

      <Slider label="Focal length f" value={f} min={40} max={150} step={1} unit="cm" onChange={setF} />

      <Stack row>
        <Stat label="Object distance u" value={u.toFixed(0)} unit="cm" />
        <Stat label="Image distance v" value={nearF ? '—' : Math.abs(v).toFixed(0)} unit="cm" />
        <Stat label="Magnification |m|" value={nearF ? '—' : magTxt} />
      </Stack>

      <Note text={note} tone={tone} />
      <Text muted content="Drag the dashed ring at the tip of the object arrow to move it closer or farther and to change its height." />
    </Stack>
  );
}
