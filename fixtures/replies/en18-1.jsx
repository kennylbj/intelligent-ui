export default function App() {
  const [angle, setAngle] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);

  useFrame((dt) => setAngle((v) => (v + dt * 170 * speed) % 720), running);

  const a = ((angle % 720) + 720) % 720;
  const th = (a * Math.PI) / 180;
  const R = 42, L = 130, CX = 340, CY = 300;
  const s = Math.sin(th), c = Math.cos(th);
  const pinY = CY - (R * c + Math.sqrt(L * L - R * R * s * s));
  const crankPinX = CX + R * s;
  const crankPinY = CY - R * c;
  const pistonTop = pinY - 14;
  const gasH = Math.max(3, pistonTop - 95);

  const liftAt = (start, len) => {
    const u = ((((a - start) % 720) + 720) % 720);
    return u <= len ? 11 * Math.sin((Math.PI * u) / len) : 0;
  };
  const inLift = liftAt(-30, 220);
  const exLift = liftAt(510, 210);

  const idx = Math.floor(a / 180);
  const names = ['Intake', 'Compression', 'Power', 'Exhaust'];
  const strokeColors = ['#2563eb', '#7c3aed', '#dc2626', '#475569'];
  const notes = [
    'Intake valve opens, the piston slides down and draws in air and fuel.',
    'Both valves are shut, the piston rises and squeezes the mixture.',
    'The spark plug fires; the burning gas expands and drives the piston down.',
    'Exhaust valve opens, the piston rises and pushes the burnt gas out.',
  ];

  let gasFill = '#bcd9ff';
  let gasOp = 0.9;
  if (idx === 1) { gasFill = '#7fa8e0'; gasOp = 0.95; }
  else if (idx === 2) { gasFill = '#ff7a45'; gasOp = Math.max(0.25, 1 - (a - 360) / 170); }
  else if (idx === 3) { gasFill = '#9aa3ad'; gasOp = 0.75; }

  const glow = a >= 356 && a < 430 ? Math.max(0, 1 - (a - 356) / 74) : 0;
  const sparkOn = a >= 356 && a < 374;

  return (
    <Stack>
      <svg viewBox="0 0 680 420">
        <defs>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c3cddb" />
            <stop offset="50%" stopColor="#eef2f8" />
            <stop offset="100%" stopColor="#c3cddb" />
          </linearGradient>
          <radialGradient id="fireGlow">
            <stop offset="0%" stopColor="#fff6b0" stopOpacity="1" />
            <stop offset="45%" stopColor="#ff9f43" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#ff5e00" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x={0} y={0} width={680} height={420} fill="#f6f8fc" />

        <rect x={256} y={234} width={168} height={140} rx={28} fill="#eef2f8" stroke="#dde5ef" strokeWidth={2} />

        <rect x={296} y={95} width={88} height={150} fill="#fdfefe" />
        <rect x={296} y={95} width={88} height={gasH} fill={gasFill} opacity={gasOp} />

        <rect x={282} y={92} width={14} height={152} rx={3} fill="url(#wallGrad)" stroke="#b9c4d3" />
        <rect x={384} y={92} width={14} height={152} rx={3} fill="url(#wallGrad)" stroke="#b9c4d3" />

        <rect x={282} y={62} width={116} height={33} rx={6} fill="#dbe3ee" stroke="#c3cddb" />

        <path d="M 232 78 L 318 78 L 318 91" fill="none" stroke="#a9cdf5" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 448 78 L 362 78 L 362 91" fill="none" stroke="#c9ced5" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />

        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#cfd8e4" strokeWidth={2} strokeDasharray="5 6" />
        <line x1={CX} y1={CY} x2={crankPinX} y2={crankPinY} stroke="#8b98a8" strokeWidth={13} strokeLinecap="round" />
        <circle cx={CX} cy={CY} r={13} fill="#5b6779" />
        <line x1={crankPinX} y1={crankPinY} x2={CX} y2={pinY} stroke="#b3bfce" strokeWidth={12} strokeLinecap="round" />
        <circle cx={crankPinX} cy={crankPinY} r={9} fill="#94a3b8" stroke="#7c8899" strokeWidth={2} />

        <rect x={298} y={pistonTop} width={84} height={36} rx={4} fill="#aab7c8" stroke="#7c8899" strokeWidth={1.5} />
        <rect x={300} y={pistonTop + 5} width={80} height={2.5} fill="#8b98a8" />
        <rect x={300} y={pistonTop + 10} width={80} height={2.5} fill="#8b98a8" />
        <circle cx={CX} cy={pinY} r={7} fill="#64748b" />

        <g transform={`translate(0, ${inLift})`}>
          <rect x={315.5} y={64} width={5} height={32} fill="#94a3b8" />
          <path d="M 306 95 L 330 95 L 325 101 L 311 101 Z" fill={inLift > 0.5 ? '#3b82f6' : '#93a3b5'} />
        </g>
        <g transform={`translate(0, ${exLift})`}>
          <rect x={359.5} y={64} width={5} height={32} fill="#94a3b8" />
          <path d="M 350 95 L 374 95 L 369 101 L 355 101 Z" fill={exLift > 0.5 ? '#f97316' : '#93a3b5'} />
        </g>

        <rect x={335} y={44} width={10} height={48} rx={3} fill="#e6ecf4" stroke="#a9b6c7" strokeWidth={1.5} />
        <rect x={338.5} y={44} width={3} height={10} fill="#c3cddb" />
        <line x1={340} y1={92} x2={340} y2={98} stroke="#7c8899" strokeWidth={2.5} strokeLinecap="round" />

        {sparkOn && <circle cx={340} cy={99} r={5} fill="#ffe066" />}
        {glow > 0 && <circle cx={340} cy={100} r={46} fill="url(#fireGlow)" opacity={glow} />}

        <text x={24} y={44} fontSize={20} fontWeight="bold" fill={strokeColors[idx]}>{names[idx]}</text>
        <text x={24} y={62} fontSize={11} fill="#94a3b8">{Math.round(a)}° / 720°</text>

        <text x={150} y={82} fontSize={12} fill="#2563eb" textAnchor="middle">Intake</text>
        <path d="M 186 78 L 214 78" stroke="#2563eb" strokeWidth={2.5} strokeLinecap="round" />
        <path d="M 208 73 L 218 78 L 208 83" fill="none" stroke="#2563eb" strokeWidth={2.5} strokeLinejoin="round" />

        <text x={530} y={82} fontSize={12} fill="#b45309" textAnchor="middle">Exhaust</text>
        <path d="M 494 78 L 466 78" stroke="#b45309" strokeWidth={2.5} strokeLinecap="round" />
        <path d="M 472 73 L 462 78 L 472 83" fill="none" stroke="#b45309" strokeWidth={2.5} strokeLinejoin="round" />

        <text x={392} y={46} fontSize={12} fill="#64748b">Spark plug</text>
        <line x1={390} y1={42} x2={350} y2={56} stroke="#cbd5e1" strokeWidth={1} />

        <text x={250} y={180} fontSize={12} fill="#64748b" textAnchor="end">Piston</text>
        <line x1={256} y1={176} x2={278} y2={176} stroke="#cbd5e1" strokeWidth={1} />

        <text x={250} y={264} fontSize={12} fill="#64748b" textAnchor="end">Connecting rod</text>
        <line x1={256} y1={260} x2={306} y2={270} stroke="#cbd5e1" strokeWidth={1} />

        <text x={250} y={332} fontSize={12} fill="#64748b" textAnchor="end">Crankshaft</text>
        <line x1={256} y1={328} x2={300} y2={310} stroke="#cbd5e1" strokeWidth={1} />
      </svg>

      <Stack row>
        <Button label={running ? 'Pause' : 'Start'} onClick={() => setRunning(!running)} primary />
        <Button label="Reset" onClick={() => { setAngle(0); setRunning(false); }} />
      </Stack>

      <Slider label="Speed" value={speed} min={0.25} max={2} step={0.25} onChange={setSpeed} />
      <Slider
        label="Crank angle"
        value={Math.round(a)}
        min={0}
        max={720}
        step={1}
        unit="°"
        onChange={(v) => { setAngle(v); setRunning(false); }}
      />

      <Note text={notes[idx]} />
    </Stack>
  );
}
