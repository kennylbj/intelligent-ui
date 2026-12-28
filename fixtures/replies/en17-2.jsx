function mix(a, b, f) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const A = p(a), B = p(b);
  const r = A.map((v, i) => Math.round(v + (B[i] - v) * f));
  return `rgb(${r[0]},${r[1]},${r[2]})`;
}
function niceStep(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  if (n <= 1) return p;
  if (n <= 2) return 2 * p;
  if (n <= 5) return 5 * p;
  return 10 * p;
}

export default function App() {
  const G0 = 9.81, RE = 6371000;
  const PAYLOAD = 15000;
  const DRY1 = 30000, PROP1 = 400000, T1 = 7.6e6, R1 = 2500;
  const DRY2 = 10000, PROP2 = 60000, T2 = 1.6e6, R2 = 300;
  const LIFT_MASS = PAYLOAD + DRY2 + PROP2 + DRY1 + PROP1;
  const WARP = 8;

  const [sim, setSim] = useState({ t: 0, alt: 0, vel: 0, p1: PROP1, p2: PROP2, sep: false, sepT: 0, done: false });
  const [running, setRunning] = useState(false);
  const [thr, setThr] = useState(100);

  useFrame((dt) => {
    const dtSim = Math.min(dt, 0.06) * WARP;
    setSim((s) => {
      if (s.done) return s;
      let { t, alt, vel, p1, p2, sep, sepT } = s;
      const n = Math.max(1, Math.min(40, Math.ceil(dtSim / 0.05)));
      const h = dtSim / n;
      for (let i = 0; i < n; i++) {
        const m = PAYLOAD + DRY2 + p2 + (sep ? 0 : DRY1 + p1);
        const g = G0 * Math.pow(RE / (RE + alt), 2);
        let th = 0;
        if (!sep && p1 > 0) { th = T1 * thr / 100; p1 = Math.max(0, p1 - R1 * thr / 100 * h); }
        else if (sep && p2 > 0) { th = T2 * thr / 100; p2 = Math.max(0, p2 - R2 * thr / 100 * h); }
        let a = (th - m * g) / m;
        if (alt <= 0 && a <= 0) { a = 0; vel = 0; alt = 0; }
        vel += a * h;
        alt += vel * h;
        if (alt < 0) { alt = 0; vel = 0; }
        t += h;
        if (!sep && p1 <= 0) { sep = true; sepT = t; }
      }
      return { t, alt, vel, p1, p2, sep, sepT, done: sep && p2 <= 0 };
    });
  }, running);

  const mass = PAYLOAD + DRY2 + sim.p2 + (sim.sep ? 0 : DRY1 + sim.p1);
  const g = G0 * Math.pow(RE / (RE + sim.alt), 2);
  const thrust = sim.done ? 0 : sim.sep ? (sim.p2 > 0 ? T2 * thr / 100 : 0) : (sim.p1 > 0 ? T1 * thr / 100 : 0);
  const weight = mass * g;
  const twr = thrust / weight;
  const gforce = thrust / (mass * 9.81);

  const kmAlt = sim.alt / 1000;
  const V = Math.max(120, kmAlt * 2);
  const sc = 340 / V;
  let hb = kmAlt - 0.38 * V;
  if (hb < 0) hb = 0;
  const Y = (h) => 380 - (h - hb) * sc;
  const ry = Y(kmAlt);
  const gy = Y(0);

  const stepKm = niceStep(V / 6);
  const ticks = [];
  const first = Math.ceil(hb / stepKm) * stepKm;
  for (let k = 0; k < 12; k++) {
    const h = first + k * stepKm;
    if (h > hb + V + 1e-6) break;
    ticks.push(h);
  }

  const skyFrac = Math.min(1, sim.alt / 90000);
  const starOp = Math.max(0, Math.min(1, (skyFrac - 0.4) * 2));
  const flameOn = thrust > 0 && !sim.done;
  const flameLen = flameOn ? 34 + 42 * (thr / 100) + Math.sin(sim.t * 25) * 6 : 0;
  const sepAge = sim.sep ? sim.t - sim.sepT : -1;

  const REFW = LIFT_MASS * G0;
  const fl = (f) => Math.max(14, Math.min(110, (f / REFW) * 62));
  const lt = fl(thrust);
  const lw = fl(weight);
  const oy = ry - 70;
  const lblFill = skyFrac < 0.45 ? '#0c2a45' : '#eaf3ff';

  const reset = () => {
    setRunning(false);
    setSim({ t: 0, alt: 0, vel: 0, p1: PROP1, p2: PROP2, sep: false, sepT: 0, done: false });
  };
  const toggle = () => {
    if (sim.done) { reset(); setRunning(true); } else setRunning(!running);
  };

  let noteText, noteTone;
  if (sim.done) {
    noteText = 'Second stage cutoff — engines out. A real launch is now moving sideways at about 7.8 km/s, fast enough to keep falling around the planet instead of back down.';
    noteTone = 'info';
  } else if (sim.alt <= 0 && twr <= 1) {
    noteText = `Thrust is smaller than weight (thrust-to-weight ${twr.toFixed(2)}), so the rocket cannot leave the pad — it just burns propellant until it is light enough.`;
    noteTone = 'warning';
  } else if (sim.alt <= 0) {
    noteText = `Thrust beats weight (thrust-to-weight ${twr.toFixed(2)}). Press Start and it lifts off.`;
    noteTone = 'success';
  } else if (!sim.sep) {
    noteText = 'Stage 1 is burning: propellant leaves the tanks, so the rocket gets lighter while thrust stays the same — acceleration keeps climbing.';
    noteTone = 'info';
  } else {
    noteText = 'Stage 2: the empty first stage is gone. A light rocket with a vacuum engine is pushed at several times the force of gravity.';
    noteTone = 'info';
  }

  const stepNow = sim.alt < 100 ? 0 : !sim.sep ? (sim.alt < 15000 ? 1 : 2) : (sim.done ? 4 : 3);
  const steps = [
    { title: '1. Ignition — push down to go up', description: 'Engines throw hot gas downward; by Newton\'s third law the rocket is shoved upward. Nothing moves until thrust exceeds the rocket\'s weight.' },
    { title: '2. Max Q — the thickest air', description: 'Around 10 km the air is still dense while the rocket is already fast, so air pressure peaks and engines are throttled back for a moment.' },
    { title: '3. Stage separation', description: 'The first stage is empty. Its tanks and engines are dead weight, so they are dropped and the second stage takes over.' },
    { title: '4. Second stage in near-vacuum', description: 'With almost no air left, a big-nozzle engine burns for minutes and the light rocket accelerates hard.' },
    { title: '5. Orbit is speed, not altitude', description: 'Staying up needs about 7.8 km/s sideways. Real launches bend over early so the climb becomes horizontal speed.' },
  ];

  const kmRead = kmAlt < 10 ? kmAlt.toFixed(2) : kmAlt.toFixed(0);

  return (
    <Stack>
      <svg viewBox="0 0 680 420">
        <defs>
          <linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={mix('#2f6fc4', '#05070f', skyFrac)} />
            <stop offset="100%" stopColor={mix('#cfe6ff', '#0f1e38', skyFrac)} />
          </linearGradient>
          <linearGradient id="flameg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff8c9" />
            <stop offset="35%" stopColor="#ffb703" />
            <stop offset="100%" stopColor="#ff4d00" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        <rect x={0} y={0} width={680} height={420} fill="url(#skyg)" />

        {starOp > 0 && [[40, 30], [120, 74], [210, 22], [300, 58], [386, 26], [462, 84], [540, 36], [612, 66], [660, 14], [94, 124], [250, 140], [500, 150]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.7 : 1.1} fill="#ffffff"
            opacity={starOp * (0.55 + 0.45 * Math.abs(Math.sin(sim.t * 0.7 + i)))} />
        ))}

        {[[170, 2.4, 52, 13], [500, 3.6, 62, 15], [320, 5.4, 44, 11]].map(([x, h, rx, r2], i) => (
          <ellipse key={i} cx={x} cy={Y(h)} rx={rx} ry={r2} fill="#ffffff" opacity={0.8} />
        ))}

        {gy < 430 && (
          <g>
            <rect x={0} y={gy} width={680} height={Math.max(0, 430 - gy)} fill="#3d6b34" />
            <rect x={0} y={gy} width={680} height={3} fill="#5c8d4b" />
            <rect x={298} y={gy - 6} width={84} height={6} fill="#8a939c" />
            <rect x={378} y={gy - 74} width={7} height={68} fill="#9aa3ad" />
            <rect x={362} y={gy - 58} width={16} height={4} fill="#9aa3ad" />
            <rect x={362} y={gy - 36} width={16} height={4} fill="#9aa3ad" />
          </g>
        )}

        {100 > hb && 100 < hb + V && (
          <g>
            <line x1={56} y1={Y(100)} x2={680} y2={Y(100)} stroke="#8fd3ff" strokeWidth={1.5} strokeDasharray="8 8" opacity={0.85} />
            <text x={672} y={Y(100) - 7} fontSize={11} fill="#8fd3ff" textAnchor="end">Kármán line · 100 km</text>
          </g>
        )}

        <rect x={0} y={38} width={54} height={344} fill="#08192b" opacity={0.22} />
        {ticks.map((h, i) => (
          <g key={i}>
            <line x1={30} y1={Y(h)} x2={44} y2={Y(h)} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={1.5} />
            <text x={26} y={Y(h) + 4} fontSize={11} fill="#eaf3ff" textAnchor="end">{h < 0.001 ? '0' : `${Math.round(h)} km`}</text>
          </g>
        ))}

        {sim.sep && sepAge < 2.5 && (
          <g opacity={Math.max(0, 1 - sepAge / 2.5)} transform={`translate(340, ${ry + 30 + sepAge * 150}) rotate(${sepAge * 40})`}>
            <rect x={-11} y={0} width={22} height={56} rx={3} fill="#c2ccd8" />
            <polygon points="-11,56 -21,72 -11,72" fill="#c0392b" />
            <polygon points="11,56 21,72 11,72" fill="#c0392b" />
          </g>
        )}

        <g>
          {flameOn && <polygon points={`328,${ry} 352,${ry} 340,${ry + flameLen}`} fill="url(#flameg)" />}
          <polygon points={`328,${ry - 30} 308,${ry} 328,${ry}`} fill="#c0392b" />
          <polygon points={`352,${ry - 30} 372,${ry} 352,${ry}`} fill="#c0392b" />
          <rect x={327} y={ry - 96} width={26} height={96} rx={5} fill="#eef2f7" />
          <rect x={327} y={ry - 96} width={9} height={96} rx={4} fill="#cfd8e3" />
          <polygon points={`327,${ry - 94} 340,${ry - 140} 353,${ry - 94}`} fill="#e04f3a" />
          <rect x={327} y={ry - 62} width={26} height={5} fill="#2b3f56" />
          <circle cx={341} cy={ry - 78} r={4} fill="#7fb2e8" />
        </g>

        <g>
          <line x1={250} y1={oy} x2={250} y2={oy - lt + 8} stroke="#ff7a29" strokeWidth={5} strokeLinecap="round" />
          <polygon points={`243,${oy - lt + 12} 257,${oy - lt + 12} 250,${oy - lt}`} fill="#ff7a29" />
          <text x={238} y={oy - lt - 5} fontSize={11} fill={lblFill} textAnchor="end" stroke="#08192b" strokeWidth={3} paintOrder="stroke">
            {`Thrust ${(thrust / 1e6).toFixed(2)} MN`}
          </text>

          <line x1={250} y1={oy} x2={250} y2={oy + lw - 8} stroke="#4aa8ff" strokeWidth={5} strokeLinecap="round" />
          <polygon points={`243,${oy + lw - 12} 257,${oy + lw - 12} 250,${oy + lw}`} fill="#4aa8ff" />
          <text x={238} y={Math.min(oy + lw + 15, 410)} fontSize={11} fill={lblFill} textAnchor="end" stroke="#08192b" strokeWidth={3} paintOrder="stroke">
            {`Weight ${(weight / 1e6).toFixed(2)} MN`}
          </text>
        </g>
      </svg>

      <Stack row>
        <Button label={running ? 'Pause' : 'Start'} onClick={toggle} primary />
        <Button label="Reset" onClick={reset} />
      </Stack>

      <Slider label="Engine throttle" value={thr} min={50} max={110} step={5} unit="%" onChange={setThr} />

      <Note text={noteText} tone={noteTone} />

      <Stack row>
        <Stat label="Time" value={sim.t.toFixed(0)} unit="s" />
        <Stat label="Altitude" value={kmRead} unit="km" />
        <Stat label="Speed" value={sim.vel.toFixed(0)} unit="m/s" />
        <Stat label="Mass" value={(mass / 1000).toFixed(0)} unit="t" />
        <Stat label="Thrust / weight" value={twr.toFixed(2)} />
        <Stat label="G-force" value={gforce.toFixed(2)} unit="g" />
      </Stack>

      <Steps items={steps} current={stepNow} />
    </Stack>
  );
}
