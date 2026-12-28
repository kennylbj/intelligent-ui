export default function App() {
  const PX = 10, LENS = 380, AX = 200;
  const [f, setF] = useState(11);
  const [u, setU] = useState(25);
  const [h, setH] = useState(6);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  const fPx = f * PX, uPx = u * PX, hPx = h * PX;
  const ax = LENS - uPx, ay = AX - hPx;

  const nearF = Math.abs(u - f) < 0.3;
  const v = nearF ? (u >= f ? 1e5 : -1e5) : (u * f) / (u - f);
  const m = nearF ? (u >= f ? -1e5 : 1e5) : -v / u;
  const hi = m * h;
  const xi = clamp(LENS + v * PX, -5000, 5000);
  const tipY = clamp(AX - hi * PX, -5000, 5000);

  const lenA = Math.hypot(fPx, hPx) || 1;
  const endA = { x: LENS + (fPx / lenA) * 1500, y: ay + (hPx / lenA) * 1500 };
  const lenB = Math.hypot(uPx, hPx) || 1;
  const endB = { x: LENS + (uPx / lenB) * 1500, y: AX + (hPx / lenB) * 1500 };
  const showC = u > f + 0.3;
  const yC = showC ? ay + (hPx * uPx) / (uPx - fPx) : 0;

  const drag = ({ x, y }) => {
    setU(clamp((LENS - x) / PX, 2, 35));
    setH(clamp((AX - y) / PX, 1, 14));
  };

  const virtual = v < 0;
  const objLabelY = clamp(ay - 26, 14, 386);
  const imgLabelY = clamp(tipY + (hi > 0 ? -18 : 22), 14, 386);

  return (
    <Stack>
      <svg viewBox="0 0 680 400">
        <rect x="0" y="0" width="680" height="400" fill="#f7fbff" />
        <line x1="0" y1={AX} x2="680" y2={AX} stroke="#d0d7de" strokeWidth="1.5" />

        {/* principal rays */}
        <line x1={ax} y1={ay} x2={LENS} y2={ay} stroke="#52c41a" strokeWidth="1.5" />
        <line x1={LENS} y1={ay} x2={endA.x} y2={endA.y} stroke="#52c41a" strokeWidth="1.5" />

        <line x1={ax} y1={ay} x2={LENS} y2={AX} stroke="#722ed1" strokeWidth="1.5" />
        <line x1={LENS} y1={AX} x2={endB.x} y2={endB.y} stroke="#722ed1" strokeWidth="1.5" />

        {showC && (
          <>
            <line x1={ax} y1={ay} x2={LENS} y2={yC} stroke="#13c2c2" strokeWidth="1.5" />
            <line x1={LENS} y1={yC} x2="680" y2={yC} stroke="#13c2c2" strokeWidth="1.5" />
          </>
        )}

        {/* dashed back-extensions for a virtual image */}
        {virtual && !nearF && (
          <>
            <line x1={LENS} y1={ay} x2={xi} y2={tipY} stroke="#52c41a" strokeWidth="1.5" strokeDasharray="6 5" />
            <line x1={LENS} y1={AX} x2={xi} y2={tipY} stroke="#722ed1" strokeWidth="1.5" strokeDasharray="6 5" />
          </>
        )}

        {/* lens */}
        <path
          d={`M ${LENS} 36 Q ${LENS + 24} ${AX} ${LENS} 364 Q ${LENS - 24} ${AX} ${LENS} 36 Z`}
          fill="#bae7ff" fillOpacity="0.6" stroke="#4aa3df" strokeWidth="2"
        />

        {/* focal points */}
        <circle cx={LENS - fPx} cy={AX} r="4" fill="#fa8c16" />
        <circle cx={LENS + fPx} cy={AX} r="4" fill="#fa8c16" />
        <text x={LENS - fPx} y={AX + 20} fontSize="12" fill="#d46b08" textAnchor="middle">F</text>
        <text x={LENS + fPx} y={AX + 20} fontSize="12" fill="#d46b08" textAnchor="middle">F′</text>

        {/* image */}
        {!nearF && (
          <>
            <line x1={xi} y1={AX} x2={xi} y2={tipY} stroke="#fa541c" strokeWidth="4"
              strokeLinecap="round" strokeDasharray={virtual ? "8 6" : "none"} />
            <polygon
              points={hi > 0
                ? `${xi},${tipY} ${xi - 8},${tipY + 16} ${xi + 8},${tipY + 16}`
                : `${xi},${tipY} ${xi - 8},${tipY - 16} ${xi + 8},${tipY - 16}`}
              fill="#fa541c"
            />
            <text x={xi} y={imgLabelY} fontSize="12" fill="#d4380d" textAnchor="middle">Image</text>
          </>
        )}

        {/* object */}
        <line x1={ax} y1={AX} x2={ax} y2={ay} stroke="#1677ff" strokeWidth="4" strokeLinecap="round" />
        <polygon points={`${ax},${ay} ${ax - 8},${ay + 16} ${ax + 8},${ay + 16}`} fill="#1677ff" />
        <text x={ax} y={objLabelY} fontSize="12" fill="#0958d9" textAnchor="middle">Object</text>

        {/* drag handle */}
        <Drag onMove={drag}>
          <circle cx={ax} cy={ay} r="17" fill="#1677ff" fillOpacity="0.15"
            stroke="#1677ff" strokeWidth="1.5" strokeDasharray="4 3" />
        </Drag>
      </svg>

      <Section title="Lens">
        <Slider label="Focal length f" value={f} onChange={setF} min={6} max={16} step={0.5} unit="cm" />
      </Section>

      <Section title="Image">
        <Stack row>
          <Stat label="Object distance u" value={u.toFixed(1)} unit="cm" />
          <Stat label="Image distance v" value={nearF ? "∞" : v.toFixed(1)} unit="cm" />
          <Stat label="Magnification" value={nearF ? "∞" : m.toFixed(2)} unit="×" />
          <Stat label="Image height" value={nearF ? "∞" : Math.abs(hi).toFixed(1)} unit="cm" />
        </Stack>
        <Tag text={nearF ? "No image" : virtual ? "Virtual · upright" : "Real · inverted"}
          color={nearF ? "default" : virtual ? "orange" : "blue"} />
      </Section>

      {nearF && (
        <Note tone="warning" text="The object sits at the focal point: the rays leave the lens parallel, so no image forms." />
      )}
      <Text muted content="Drag the dashed circle at the tip of the blue arrow. Green, violet and teal are the three principal rays; dashed lines are virtual back-extensions." />
    </Stack>
  );
}
