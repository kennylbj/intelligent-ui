const G0 = 9.81;
const R_EARTH = 6371000;
const DRY1 = 25000;
const DRY2 = 10000;
const PAYLOAD = 5000;
const PROP1 = 380000;
const PROP2 = 95000;
const THRUST1 = 7.2e6;
const THRUST2 = 1.4e6;
const ISP1 = 300;
const ISP2 = 350;
const CDA = 4.0;

function initialState() {
  const mass = DRY1 + PROP1 + DRY2 + PAYLOAD + PROP2;
  return {
    t: 0,
    alt: 0,
    x: 0,
    v: 0,
    stage: 1,
    prop1: PROP1,
    prop2: PROP2,
    q: 0,
    maxQ: 0,
    accel: 0,
    twr: THRUST1 / (mass * G0),
    status: 'pad',
    trail: [],
    lastTrailT: -999,
    sepAge: 0,
    pitch: 0
  };
}

function stepSim(s, dt, throttle) {
  if (s.status === 'orbit') return s;

  const th = Math.max(0, Math.min(1, throttle / 100));
  const t = s.t + dt;
  const stage = s.stage;
  const prop = stage === 1 ? s.prop1 : s.prop2;
  const mass =
    stage === 1
      ? DRY1 + s.prop1 + DRY2 + PAYLOAD + s.prop2
      : DRY2 + PAYLOAD + s.prop2;
  const Tfull = stage === 1 ? THRUST1 : THRUST2;
  const isp = stage === 1 ? ISP1 : ISP2;

  const hasProp = prop > 0.1;
  const T = hasProp ? Tfull * th : 0;
  const mdot = T / (isp * G0);
  const use = Math.min(prop, mdot * dt);

  let prop1 = s.prop1 - (stage === 1 ? use : 0);
  let prop2 = s.prop2 - (stage === 2 ? use : 0);

  let pitch = t < 8 ? 0 : Math.min(85, (t - 8) * 0.55);
  if (s.alt > 170000) {
    pitch = Math.max(pitch, Math.min(90, 70 + ((s.alt - 170000) / 30000) * 20));
  }
  if (s.alt > 200000) pitch = 90;

  const rad = (pitch * Math.PI) / 180;
  const rho = 1.225 * Math.exp(-Math.max(0, s.alt) / 8500);
  const q = 0.5 * rho * s.v * s.v;
  const drag = q * CDA;
  const g = G0 * Math.pow(R_EARTH / (R_EARTH + Math.max(0, s.alt)), 2);
  const twr = T / (mass * G0);

  let accel = (T - drag) / mass - g * Math.cos(rad);
  let v = s.v;
  let alt = s.alt;

  if (alt <= 0.01 && v <= 0.01 && twr <= 1) {
    accel = 0;
    v = 0;
    alt = 0;
  } else {
    v = Math.max(0, s.v + accel * dt);
    alt = Math.max(0, s.alt + v * Math.cos(rad) * dt);
  }

  let newStage = stage;
  let sepAge = s.sepAge + dt;
  if (stage === 1 && prop1 <= 0) {
    prop1 = 0;
    newStage = 2;
    sepAge = 0;
  }

  const x = s.x + v * Math.sin(rad) * dt;
  const status =
    v >= 7800 && alt >= 120000
      ? 'orbit'
      : alt > 0 || v > 0
      ? 'flight'
      : 'pad';

  let trail = s.trail;
  let lastTrailT = s.lastTrailT;
  if (t - lastTrailT > 4 && alt > 100) {
    trail = trail.concat([{ x, alt }]);
    if (trail.length > 90) trail = trail.slice(trail.length - 90);
    lastTrailT = t;
  }

  return {
    ...s,
    t,
    alt,
    x,
    v,
    stage: newStage,
    prop1,
    prop2,
    q,
    maxQ: Math.max(s.maxQ, q),
    accel,
    twr,
    status,
    trail,
    lastTrailT,
    sepAge,
    pitch
  };
}

export default function App() {
  const [throttle, setThrottle] = useState(100);
  const [running, setRunning] = useState(false);
  const [sim, setSim] = useState(initialState);

  useFrame(
    (dt) => {
      setSim((s) => stepSim(s, Math.min(dt, 0.05) * 10, throttle));
    },
    running && sim.status !== 'orbit'
  );

  const isOrbit = sim.status === 'orbit';
  const massNow =
    sim.stage === 1
      ? DRY1 + sim.prop1 + DRY2 + PAYLOAD + sim.prop2
      : DRY2 + PAYLOAD + sim.prop2;
  const thrustNow = isOrbit ? 0 : (sim.stage === 1 ? THRUST1 : THRUST2) * (throttle / 100);
  const twrNow = thrustNow / (massNow * G0);
  const propPct = Math.max(
    0,
    ((sim.prop1 + sim.prop2) / (PROP1 + PROP2)) * 100
  ).toFixed(0);

  const mapAlt = (alt) => 360 - (Math.min(alt / 1000, 220) / 220) * 260;
  const mapX = (x) => 80 + (Math.min(x, 1800000) / 1800000) * 520;

  const yPx = mapAlt(sim.alt);
  const xPx = mapX(sim.x);
  const pitchDeg = sim.pitch;
  const altKm = sim.alt / 1000;
  const starOpacity = Math.min(1, Math.max(0, (altKm - 15) / 70));

  const trailPts = sim.trail
    .map((p) => `${mapX(p.x)},${mapAlt(p.alt)}`)
    .join(' ');

  const propRemaining = sim.stage === 1 ? sim.prop1 : sim.prop2;
  const engineOn =
    !isOrbit && sim.t > 0 && propRemaining > 0 && throttle > 0;
  const flameLen = engineOn
    ? 14 + throttle * 0.22 + (sim.stage === 2 ? 4 : 0)
    : 0;

  let note = '';
  let noteTone = 'info';

  if (isOrbit) {
    note =
      'Orbital speed reached: about 7.8 km/s sideways. The rocket is now falling around Earth instead of back to the ground.';
    noteTone = 'success';
  } else if (sim.t === 0 && !running) {
    note =
      'Set thrust above roughly 70% and press Ignite. A rocket lifts off only when thrust exceeds its weight.';
  } else if (sim.alt < 1 && twrNow <= 1) {
    note =
      'Thrust is below weight, so the rocket stays on the pad while propellant burns away.';
    noteTone = 'warning';
  } else if (sim.stage === 1 && sim.prop1 <= 0) {
    note =
      'Stage 1 is empty and jettisoned. Stage 2 now burns with much less mass.';
  } else if (sim.stage === 2 && sim.prop2 <= 0) {
    note =
      'Stage 2 ran out of propellant before orbital speed. Reset and try full throttle.';
    noteTone = 'warning';
  } else if (sim.stage === 1 && sim.q > 20000) {
    note =
      'High dynamic pressure: aerodynamic load peaks as the rocket climbs through thick air.';
    noteTone = 'warning';
  } else if (sim.stage === 1) {
    note =
      'Stage 1 burns propellant, so the vehicle gets lighter and acceleration climbs.';
  } else {
    note =
      'Pitch over downrange: the rocket builds horizontal speed for orbit.';
  }

  const mainLabel = isOrbit
    ? 'Launch again'
    : running
    ? 'Pause'
    : sim.t === 0
    ? 'Ignite'
    : 'Resume';

  function onMain() {
    if (isOrbit) {
      setSim(initialState());
      setRunning(true);
      return;
    }
    setRunning((r) => !r);
  }

  function reset() {
    setSim(initialState());
    setRunning(false);
  }

  return (
    <Stack>
      <svg viewBox="0 0 680 400">
        <defs>
          <linearGradient id="sky" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#bfdbfe" />
            <stop offset="55%" stopColor="#60a5fa" />
            <stop offset="82%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient id="flame" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff7ed" />
            <stop offset="40%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>

        <rect x={0} y={0} width={680} height={400} fill="url(#sky)" />

        <g fill="#ffffff" opacity={starOpacity}>
          <circle cx={430} cy={50} r={1.2} />
          <circle cx={520} cy={32} r={1} />
          <circle cx={610} cy={70} r={1.4} />
          <circle cx={380} cy={90} r={0.9} />
          <circle cx={650} cy={120} r={1.1} />
          <circle cx={470} cy={130} r={0.8} />
          <circle cx={560} cy={100} r={1.3} />
          <circle cx={300} cy={40} r={1} />
          <circle cx={210} cy={60} r={0.9} />
          <circle cx={140} cy={30} r={1.1} />
          <circle cx={90} cy={90} r={0.8} />
          <circle cx={640} cy={160} r={1} />
          <circle cx={400} cy={170} r={0.7} />
          <circle cx={590} cy={190} r={0.9} />
        </g>

        <path
          d="M0,374 Q340,338 680,374 L680,400 L0,400 Z"
          fill="#0f3d2e"
        />
        <path
          d="M0,374 Q340,338 680,374"
          fill="none"
          stroke="#86efac"
          strokeWidth={2}
          opacity={0.6}
        />

        <line
          x1={40}
          y1={242}
          x2={640}
          y2={242}
          stroke="#e2e8f0"
          strokeWidth={1}
          strokeDasharray="6 6"
          opacity={0.5}
        />
        <text x={44} y={236} fill="#e2e8f0" fontSize={11}>
          Kármán line · 100 km
        </text>

        <text x={12} y={364} fill="#0f172a" fontSize={11}>
          0
        </text>
        <text x={12} y={246} fill="#e2e8f0" fontSize={11}>
          100
        </text>
        <text x={12} y={128} fill="#e2e8f0" fontSize={11}>
          200 km
        </text>

        <g>
          <rect x={56} y={284} width={7} height={76} fill="#475569" />
          <rect x={48} y={312} width={23} height={4} fill="#64748b" />
          <rect x={48} y={336} width={23} height={4} fill="#64748b" />
          <rect x={50} y={356} width={40} height={4} fill="#334155" />
        </g>

        {trailPts && (
          <polyline
            points={trailPts}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={2}
            strokeDasharray="4 4"
            opacity={0.85}
          />
        )}

        {sim.stage === 2 && sim.sepAge < 3 && (
          <g
            transform={`translate(${xPx - 14 - sim.sepAge * 10} ${
              yPx + 12 + sim.sepAge * 22
            }) rotate(${pitchDeg - 15})`}
            opacity={Math.max(0, 1 - sim.sepAge / 3)}
          >
            <rect
              x={-5}
              y={-18}
              width={10}
              height={18}
              rx={1}
              fill="#cbd5e1"
              stroke="#334155"
              strokeWidth={1}
            />
          </g>
        )}

        <g transform={`translate(${xPx} ${yPx}) rotate(${pitchDeg})`}>
          {flameLen > 0 && (
            <g>
              <path
                d={`M-6,0 Q0,${flameLen} 6,0 Z`}
                fill="url(#flame)"
                opacity={0.95}
              />
              <path
                d={`M-3,0 Q0,${flameLen * 0.55} 3,0 Z`}
                fill="#fef3c7"
                opacity={0.9}
              />
            </g>
          )}

          {sim.stage === 1 ? (
            <g>
              <rect
                x={-7}
                y={-40}
                width={14}
                height={40}
                rx={2}
                fill="#e2e8f0"
                stroke="#334155"
                strokeWidth={1.5}
              />
              <polygon points="-7,0 -15,8 -7,8" fill="#ef4444" />
              <polygon points="7,0 15,8 7,8" fill="#ef4444" />
              <rect
                x={-6}
                y={-76}
                width={12}
                height={36}
                rx={2}
                fill="#f8fafc"
                stroke="#334155"
                strokeWidth={1.5}
              />
              <path
                d="M-6,-76 L0,-92 L6,-76 Z"
                fill="#f8fafc"
                stroke="#334155"
                strokeWidth={1.5}
              />
              <line
                x1={-7}
                y1={-40}
                x2={7}
                y2={-40}
                stroke="#334155"
                strokeWidth={1.5}
              />
            </g>
          ) : (
            <g>
              <rect
                x={-6}
                y={-38}
                width={12}
                height={38}
                rx={2}
                fill="#f8fafc"
                stroke="#334155"
                strokeWidth={1.5}
              />
              <path
                d="M-6,-38 L0,-56 L6,-38 Z"
                fill="#f8fafc"
                stroke="#334155"
                strokeWidth={1.5}
              />
              <rect
                x={-4}
                y={-30}
                width={8}
                height={14}
                rx={1}
                fill="#93c5fd"
                opacity={0.8}
              />
            </g>
          )}
        </g>

        <text x={16} y={24} fill="#f8fafc" fontSize={14} fontWeight="bold">
          {isOrbit
            ? 'ORBIT INSERTION'
            : sim.stage === 1
            ? 'STAGE 1'
            : 'STAGE 2'}
        </text>
        <text x={16} y={42} fill="#cbd5e1" fontSize={11}>
          {`T+${Math.round(sim.t)} s · ${Math.round(sim.v)} m/s`}
        </text>
        <text x={664} y={24} textAnchor="end" fill="#f8fafc" fontSize={11}>
          Orbit needs ~7.8 km/s sideways
        </text>
      </svg>

      <Stack row>
        <Slider
          label="Throttle"
          value={throttle}
          min={0}
          max={100}
          step={1}
          unit="%"
          onChange={setThrottle}
        />
        <Button label={mainLabel} onClick={onMain} primary />
        <Button label="Reset" onClick={reset} />
      </Stack>

      <Stack row>
        <Stat label="Altitude" value={(sim.alt / 1000).toFixed(1)} unit="km" />
        <Stat label="Speed" value={(sim.v / 1000).toFixed(2)} unit="km/s" />
        <Stat label="Thrust / weight" value={twrNow.toFixed(2)} unit="×" />
        <Stat label="Propellant left" value={propPct} unit="%" />
      </Stack>

      <Note text={note} tone={noteTone} />
    </Stack>
  );
}
