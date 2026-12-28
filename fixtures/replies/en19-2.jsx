const W = 760, H = 470, AX = 235, XL = 380, S = 6;
const DO_MIN = 6, DO_MAX = 55;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function Arrow({ x, y0, y1, color, dashed }) {
  const len = Math.abs(y1 - y0);
  const dir = y1 < y0 ? -1 : 1;
  const head = Math.min(13, Math.max(5, len * 0.45));
  const hw = head * 0.42;
  return (
    <g>
      <line x1={x} y1={y0} x2={x} y2={y1 - dir * head} stroke={color} strokeWidth={3.2}
        strokeDasharray={dashed ? '7 5' : undefined} strokeLinecap="round" />
      <polygon points={`${x},${y1} ${x - hw},${y1 - dir * head} ${x + hw},${y1 - dir * head}`} fill={color} />
    </g>
  );
}

export default function App() {
  const [dist, setDist] = useState(25);
  const [f, setF] = useState(10);
  const [h, setH] = useState(6);

  // thin lens: 1/f = 1/do + 1/di
  const near = Math.abs(dist - f) < 0.12;
  const di = near ? Infinity : (dist * f) / (dist - f);
  const m = near ? Infinity : -di / dist;
  const real = !near && di > 0;

  const xo = XL - dist * S;
  const yTip = AX - h * S;
  const xF = XL - f * S;
  const xFp = XL + f * S;

  const imgX = XL + di * S;
  const imgTipY = AX - m * h * S;
  const imgVisible = !near && imgX > 26 && imgX < W - 26 && Math.abs(imgTipY - AX) < 200;
  const imgLabelY = imgTipY > AX ? imgTipY + 22 : imgTipY - 14;

  // ray endpoints at the right edge of the picture
  const yAend = yTip + ((AX - yTip) / (f * S)) * (W - XL);
  const yBend = AX + ((AX - yTip) / (XL - xo)) * (W - XL);
  const yC = yTip + ((AX - yTip) / ((dist - f) * S)) * (XL - xo);

  const tags = near
    ? [{ text: 'No image — object at F', color: 'default' }]
    : [
        { text: real ? 'Real image' : 'Virtual image', color: real ? 'green' : 'orange' },
        { text: m < 0 ? 'Inverted' : 'Upright', color: m < 0 ? 'blue' : 'green' },
        {
          text: Math.abs(m) > 1.02 ? 'Magnified' : Math.abs(m) < 0.98 ? 'Reduced' : 'Same size',
          color: 'default',
        },
      ];

  return (
    <Stack>
      <svg viewBox="0 0 760 470">
        <defs>
          <clipPath id="lensClip"><rect x="0" y="0" width="760" height="470" /></clipPath>
        </defs>
        <rect x="0" y="0" width="760" height="470" rx="12" fill="#f8fafc" />
        <line x1="16" y1={AX} x2="744" y2={AX} stroke="#cbd5e1" strokeWidth="1.5" />

        <path d={`M ${XL} 100 Q ${XL + 30} ${AX} ${XL} 370 Q ${XL - 30} ${AX} ${XL} 100 Z`}
          fill="#dbeafe" stroke="#3b82f6" strokeWidth="2.5" />

        <g clipPath="url(#lensClip)" stroke="#64748b" strokeWidth="1.3" fill="none" opacity="0.85">
          <line x1={xo} y1={yTip} x2={XL} y2={yTip} />
          <line x1={XL} y1={yTip} x2={W} y2={yAend} />
          <line x1={xo} y1={yTip} x2={XL} y2={AX} />
          <line x1={XL} y1={AX} x2={W} y2={yBend} />
          {!near && <line x1={xo} y1={yTip} x2={XL} y2={yC} />}
          {!near && <line x1={XL} y1={yC} x2={W} y2={yC} />}
          {!near && di < 0 && <line x1={XL} y1={yTip} x2={imgX} y2={imgTipY} strokeDasharray="6 5" />}
          {!near && di < 0 && <line x1={XL} y1={yC} x2={imgX} y2={imgTipY} strokeDasharray="6 5" />}
        </g>

        <circle cx={xF} cy={AX} r="4.5" fill="#f59e0b" />
        <circle cx={xFp} cy={AX} r="4.5" fill="#f59e0b" />
        <text x={xF} y={AX + 22} textAnchor="middle" fontSize="13" fill="#b45309">F</text>
        <text x={xFp} y={AX + 22} textAnchor="middle" fontSize="13" fill="#b45309">F′</text>

        {imgVisible && (
          <g>
            <Arrow x={imgX} y0={AX} y1={imgTipY} color="#e11d48" dashed={!real} />
            <text x={imgX} y={imgLabelY} textAnchor="middle" fontSize="13" fontWeight="600" fill="#e11d48">Image</text>
          </g>
        )}

        <Drag onMove={({ x }) => setDist(clamp((XL - x) / S, DO_MIN, DO_MAX))}>
          <g>
            <rect x={xo - 16} y={yTip - 22} width="32" height={h * S + 36} fill="transparent" />
            <Arrow x={xo} y0={AX} y1={yTip} color="#1677ff" />
            <text x={xo} y={yTip - 28} textAnchor="middle" fontSize="13" fontWeight="600" fill="#1677ff">Object</text>
            <circle cx={xo} cy={AX} r="4.5" fill="#1677ff" />
          </g>
        </Drag>
      </svg>

      <Text content="Drag the blue object along the axis. Rays: parallel → through F′, straight through the centre, and through F → parallel." muted />

      <Stack row>
        <Slider label="Focal length f" value={f} min={6} max={20} step={0.5} unit="cm" onChange={setF} />
        <Slider label="Object height" value={h} min={2} max={8} step={0.5} unit="cm" onChange={setH} />
        <Button label="Reset" onClick={() => { setDist(25); setF(10); setH(6); }} />
      </Stack>

      <Stack row>
        <Stat label="Object distance" value={dist.toFixed(1)} unit="cm" />
        <Stat label="Image distance" value={near ? '∞' : Math.abs(di).toFixed(1)} unit="cm" />
        <Stat label="Magnification" value={near ? '—' : m.toFixed(2)} unit="×" />
        <Stat label="Image height" value={near ? '—' : Math.abs(m * h).toFixed(1)} unit="cm" />
      </Stack>

      <Stack row>
        {tags.map((t, i) => <Tag key={i} text={t.text} color={t.color} />)}
      </Stack>

      {near && (
        <Note tone="warning" text="The object sits at the focal point: the refracted rays are parallel, so no image is formed (the image would be at infinity)." />
      )}
      {!near && !imgVisible && (
        <Note tone="info" text="The image is outside the picture — move the object further from the focal point to bring it back into view." />
      )}
    </Stack>
  );
}
