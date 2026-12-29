const T_END = 500;
const EVENTS = [
  { t: 0, title: 'Ignition and liftoff', description: 'Engines light. Once thrust beats the rocket\'s weight, it rises off the pad.' },
  { t: 70, title: 'Max Q', description: 'Peak aerodynamic pressure — the airframe is pushed hardest here, so the engines throttle down.' },
  { t: 160, title: 'Booster separation', description: 'The first stage is empty and drops away. The second stage lights.' },
  { t: 230, title: 'Fairing jettison', description: 'The nose shell splits off — the air is thin now, so it is dead weight.' },
  { t: 430, title: 'Second-stage cutoff', description: 'Engines stop. The vehicle coasts on the speed it has built up.' },
  { t: 490, title: 'Orbit', description: 'Fast enough sideways that it keeps falling around Earth instead of back down.' },
];

const CLOUDS = [
  { x: 108, y: 128, rx: 62, ry: 16 },
  { x: 566, y: 92, rx: 70, ry: 18 },
  { x: 470, y: 215, rx: 52, ry: 13 },
];

export default function App() {
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);

  useFrame((dt) => {
    if (t >= T_END) { setRunning(false); return; }
    setT(Math.min(T_END, t + dt * 20));
  }, running);

  const alt = 200 * Math.pow(t / T_END, 1.8);
  const vel = 7.8 * Math.pow(t / T_END, 1.3);
  const fuel = Math.max(0, 100 - 100 * Math.min(1, t / 430));

  let cur = 0;
  EVENTS.forEach((e, i) => { if (t >= e.t) cur = i; });

  const f = Math.min(1, alt / 70);
  const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(',')})`;
  const skyTop = mix([72, 132, 202], [4, 6, 18]);
  const skyBot = mix([176, 215, 240], [18, 22, 48]);

  const groundShift = 900 * Math.sqrt(alt / 200);
  const groundY = 330 + groundShift;
  const cloudOp = Math.max(0, 1 - alt / 22);
  const towerOp = Math.max(0, 1 - groundShift / 220);

  const sepShift = t >= 160 ? Math.min(380, Math.pow(t - 160, 1.5) * 1.6) : 0;
  const sepOp = Math.max(0, 1 - sepShift / 320);

  const firing = t < 430;
  const throttle = t > 55 && t < 85 ? 0.65 : 1;
  const flameLen = (62 + 10 * Math.sin(t * 30)) * throttle;
  const flameY = t < 160 ? 306 + sepShift : 246;

  return (
    <Stack>
      <svg viewBox="0 0 680 400">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBot} />
          </linearGradient>
        </defs>

        <rect x={0} y={0} width={680} height={400} fill="url(#sky)" />

        {Array.from({ length: 28 }, (_, i) => (
          <circle key={i} cx={(i * 97 + 17) % 678 + 1} cy={(i * 53 + 11) % 200 + 2}
            r={i % 3 === 0 ? 1.5 : 1} fill="#ffffff" opacity={f} />
        ))}

        {CLOUDS.map((c, i) => (
          <ellipse key={i} cx={c.x} cy={c.y + groundShift * 0.9} rx={c.rx} ry={c.ry}
            fill="#ffffff" opacity={cloudOp * 0.55} />
        ))}

        <path d={`M0 ${groundY + 30} Q 340 ${groundY - 25} 680 ${groundY + 30} L680 470 L0 470 Z`} fill="#3f6b52" />

        <g opacity={towerOp}>
          <rect x={294} y={groundY - 160} width={8} height={165} fill="var(--ui-muted)" />
          <line x1={302} y1={groundY - 120} x2={326} y2={groundY - 120} stroke="var(--ui-muted)" strokeWidth={4} />
        </g>

        {/* exhaust */}
        {firing && (
          <g>
            <polygon points={`${340 - 15},${flameY} ${340 + 15},${flameY} 340,${flameY + flameLen}`} fill="#ff9a3c" opacity={0.9} />
            <polygon points={`${340 - 8},${flameY} ${340 + 8},${flameY} 340,${flameY + flameLen * 0.6}`} fill="#fff0a8" />
          </g>
        )}

        {/* second-stage nozzle, hidden while the booster is attached */}
        {t >= 160 && <polygon points="334,234 346,234 350,246 330,246" fill="#8a97a6" />}

        {/* upper stage */}
        <rect x={328} y={190} width={24} height={44} rx={3} fill="#eef3f8" stroke="#9aa9ba" strokeWidth={1.5} />

        {/* fairing, then its two halves flying off */}
        {t < 230 ? (
          <polygon points="340,148 353,190 327,190" fill="#eef3f8" stroke="#9aa9ba" strokeWidth={1.5} />
        ) : t < 310 ? (
          <g opacity={Math.max(0, 1 - (t - 230) / 70)}>
            <polygon points="340,148 327,190 340,190"
              transform={`translate(${-Math.min(70, (t - 230) * 1.4)}, ${Math.min(140, (t - 230) * 1.1)})`}
              fill="#eef3f8" stroke="#9aa9ba" strokeWidth={1.5} />
            <polygon points="340,148 353,190 340,190"
              transform={`translate(${Math.min(70, (t - 230) * 1.4)}, ${Math.min(140, (t - 230) * 1.1)})`}
              fill="#eef3f8" stroke="#9aa9ba" strokeWidth={1.5} />
          </g>
        ) : null}

        {/* booster / first stage */}
        <g transform={`translate(0, ${sepShift})`} opacity={sepOp}>
          <polygon points="325,268 311,296 325,296" fill="#c7d2de" />
          <polygon points="355,268 369,296 355,296" fill="#c7d2de" />
          <rect x={325} y={238} width={30} height={56} rx={3} fill="#e4ebf3" stroke="#93a4b6" strokeWidth={1.5} />
          <polygon points="332,294 348,294 352,306 328,306" fill="#8a97a6" />
        </g>
      </svg>

      <Stack row>
        <Button label={running ? 'Pause' : 'Play'} primary
          onClick={() => { if (t >= T_END) setT(0); setRunning(!running); }} />
        <Button label="Reset" onClick={() => { setT(0); setRunning(false); }} />
      </Stack>

      <Slider label="Mission time" min={0} max={T_END} step={1} unit="s"
        value={Math.round(t)} onChange={(v) => { setT(v); setRunning(false); }} />

      <Stack row>
        <Stat label="Altitude" value={alt.toFixed(0)} unit="km" />
        <Stat label="Speed" value={vel.toFixed(2)} unit="km/s" />
        <Stat label="Thrust" value={firing ? (throttle < 1 ? '65%' : '100%') : '0%'} />
      </Stack>

      <Progress label="Propellant remaining" value={fuel} max={100} unit="%" />

      <Steps items={EVENTS.map((e) => ({ title: e.title, description: e.description }))} current={cur} />

      <Note tone="info" text="Thrust has to beat weight before anything moves. Staging throws away empty tanks so the rest of the vehicle has far less mass to push, and throttling down at Max Q keeps the airframe from being torn apart." />
    </Stack>
  );
}
