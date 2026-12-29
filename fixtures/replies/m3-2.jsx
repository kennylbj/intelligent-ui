export default function App() {
  const FH = 56;
  const [pos, setPos] = useState(0);        // 轿厢位置，0 = 1层
  const [target, setTarget] = useState(0);  // 目标楼层
  const [door, setDoor] = useState(0);      // 开门程度 0~1
  const [phase, setPhase] = useState('idle');
  const [timer, setTimer] = useState(0);
  const [paused, setPaused] = useState(false);

  useFrame((dt) => {
    const d = Math.min(dt, 0.05);
    if (phase === 'moving') {
      const diff = target - pos;
      if (Math.abs(diff) < 0.001) { setPos(target); setPhase('opening'); setTimer(0); return; }
      const step = 1.4 * d;
      if (Math.abs(diff) <= step) { setPos(target); setPhase('opening'); setTimer(0); }
      else setPos(pos + Math.sign(diff) * step);
    } else if (phase === 'opening') {
      const nd = Math.min(1, door + 2.4 * d);
      setDoor(nd);
      if (nd >= 1) { setPhase('open'); setTimer(0); }
    } else if (phase === 'open') {
      if (timer >= 1.3) { setPhase('closing'); setTimer(0); }
      else setTimer(timer + d);
    } else if (phase === 'closing') {
      const nd = Math.max(0, door - 2.4 * d);
      setDoor(nd);
      if (nd <= 0) { setPhase('idle'); setTimer(0); }
    } else if (Math.abs(target - pos) > 0.001) {
      setPhase('moving');
    }
  }, !paused);

  const go = (f) => {
    setTarget(f);
    if (phase === 'idle' && Math.abs(pos - f) < 0.01) { setPhase('opening'); setTimer(0); }
    else if (phase === 'open' && Math.abs(pos - f) > 0.01) { setPhase('closing'); setTimer(0); }
  };

  const carTop = 386 - pos * FH;
  const cwTop = 110 + pos * FH;
  const angle = (pos * FH / 29) * 57.2958;
  const ty = 408 - target * FH;

  const phaseLabel = {
    idle: '待机', moving: '运行中', opening: '开门中', open: '门已打开', closing: '关门中'
  }[phase];

  return (
    <Stack>
      <svg viewBox="0 0 460 470">
        <defs>
          <clipPath id="carClip">
            <rect x={100} y={carTop} width={72} height={44} />
          </clipPath>
          {[0, 1, 2, 3, 4, 5].map(i => (
            <clipPath id={`ldClip${i}`} key={i}>
              <rect x={222} y={386 - i * FH} width={64} height={44} />
            </clipPath>
          ))}
        </defs>

        {/* 楼体 */}
        <rect x={60} y={94} width={400} height={336} fill="var(--ui-panel)" stroke="var(--ui-line)" strokeWidth={1} />
        {[1, 2, 3, 4, 5].map(k => (
          <line key={k} x1={286} y1={430 - k * FH} x2={460} y2={430 - k * FH} stroke="var(--ui-line)" strokeWidth={1} />
        ))}

        {/* 井道 */}
        <rect x={82} y={94} width={140} height={336} fill="var(--ui-soft)" />
        <line x1={82} y1={94} x2={82} y2={430} stroke="var(--ui-ink)" strokeWidth={2} />
        <line x1={222} y1={94} x2={222} y2={430} stroke="var(--ui-ink)" strokeWidth={2} />

        {/* 钢丝绳 */}
        <line x1={136} y1={carTop} x2={136} y2={54} stroke="var(--ui-muted)" strokeWidth={2} />
        <line x1={194} y1={cwTop} x2={194} y2={54} stroke="var(--ui-muted)" strokeWidth={2} />

        {/* 曳引轮 */}
        <circle cx={165} cy={54} r={29} fill="var(--ui-panel)" stroke="var(--ui-ink)" strokeWidth={2} />
        <g transform={`rotate(${angle}, 165, 54)`}>
          <line x1={136} y1={54} x2={194} y2={54} stroke="var(--ui-line)" strokeWidth={2} />
          <line x1={165} y1={25} x2={165} y2={83} stroke="var(--ui-line)" strokeWidth={2} />
        </g>
        <circle cx={165} cy={54} r={5} fill="var(--ui-ink)" />

        {/* 对重 */}
        <rect x={186} y={cwTop} width={16} height={40} rx={2} fill="var(--ui-line)" stroke="var(--ui-ink)" strokeWidth={1.5} />

        {/* 轿厢 */}
        <rect x={100} y={carTop} width={72} height={44} fill="var(--ui-panel)" stroke="var(--ui-ink)" strokeWidth={2} />
        <g clipPath="url(#carClip)">
          <rect x={100 - door * 36} y={carTop} width={36} height={44} fill="var(--ui-accent)" stroke="var(--ui-ink)" strokeWidth={1} />
          <rect x={136 + door * 36} y={carTop} width={36} height={44} fill="var(--ui-accent)" stroke="var(--ui-ink)" strokeWidth={1} />
        </g>

        {/* 各层厅门 */}
        {[0, 1, 2, 3, 4, 5].map(i => {
          const top = 386 - i * FH;
          const open = Math.abs(pos - i) < 0.02 ? door : 0;
          const dx = open * 32;
          return (
            <g key={i}>
              <rect x={222} y={top} width={64} height={44} fill="var(--ui-soft)" />
              <g clipPath={`url(#ldClip${i})`}>
                <rect x={222 - dx} y={top} width={32} height={44} fill="var(--ui-accent)" stroke="var(--ui-ink)" strokeWidth={1} />
                <rect x={254 + dx} y={top} width={32} height={44} fill="var(--ui-accent)" stroke="var(--ui-ink)" strokeWidth={1} />
              </g>
              <rect x={222} y={top} width={64} height={44} fill="none" stroke="var(--ui-ink)" strokeWidth={1.5} />
            </g>
          );
        })}

        {/* 楼层号（可点击） */}
        {[0, 1, 2, 3, 4, 5].map(i => (
          <g key={i} onClick={() => go(i)}>
            <circle cx={350} cy={408 - i * FH} r={16}
              fill={i === Math.round(pos) ? 'var(--ui-accent)' : 'var(--ui-panel)'}
              stroke="var(--ui-line)" strokeWidth={1} />
            <text x={350} y={413 - i * FH} textAnchor="middle" fontSize={14} fill="var(--ui-ink)">{i + 1}</text>
          </g>
        ))}

        {/* 目标楼层指示 */}
        <polygon points={`448,${ty - 8} 448,${ty + 8} 434,${ty}`} fill="var(--ui-accent)" />
      </svg>

      <Stack row>
        {[0, 1, 2, 3, 4, 5].map(f => (
          <Button key={f} label={`${f + 1} 层`} onClick={() => go(f)} primary={target === f} />
        ))}
      </Stack>

      <Stack row>
        <Stat label="当前楼层" value={Math.round(pos) + 1} unit="层" />
        <Stat label="目标楼层" value={target + 1} unit="层" />
        <Stat label="状态" value={phaseLabel} />
        <Button label={paused ? '继续' : '暂停'} onClick={() => setPaused(!paused)} />
      </Stack>

      <Note text="轿厢上升时对重下降，钢丝绳绕过曳引轮带动轿厢；到达目标楼层后自动开门，停留片刻再关门。" />
    </Stack>
  );
}
