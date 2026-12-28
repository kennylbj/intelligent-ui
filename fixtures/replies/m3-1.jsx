export default function App() {
  const FY = [340, 292, 244, 196, 148, 100]; // 1F~6F 轿厢中心的 y 坐标
  const SPEED = 110; // 像素/秒
  const [s, setS] = useState({ pos: 340, target: null, door: 0, phase: 'idle', hold: 0, dir: 0 });
  const [paused, setPaused] = useState(false);

  useFrame((dt) => {
    setS((p) => {
      let { pos, target, door, phase, hold, dir } = p;
      const d = Math.min(dt, 0.05);
      if (phase === 'moving' && target !== null) {
        const goal = FY[target];
        const dist = goal - pos;
        const step = SPEED * d;
        if (Math.abs(dist) <= step) {
          pos = goal; dir = 0; phase = 'opening';
        } else {
          pos = pos + Math.sign(dist) * step;
          dir = dist < 0 ? 1 : -1;
        }
      } else if (phase === 'opening') {
        door = Math.min(1, door + d * 2.2);
        if (door >= 1) { phase = 'open'; hold = 0; }
      } else if (phase === 'open') {
        hold = hold + d;
        if (hold > 1.8) phase = 'closing';
      } else if (phase === 'closing') {
        door = Math.max(0, door - d * 2.2);
        if (door <= 0) {
          door = 0;
          if (target !== null && Math.abs(pos - FY[target]) > 0.5) phase = 'moving';
          else { phase = 'idle'; target = null; dir = 0; }
        }
      }
      if (pos === p.pos && door === p.door && phase === p.phase && target === p.target && hold === p.hold && dir === p.dir) return p;
      return { pos, target, door, phase, hold, dir };
    });
  }, !paused);

  const clickFloor = (i) => {
    setS((p) => {
      if (Math.abs(p.pos - FY[i]) < 0.6 && p.door > 0.05) return { ...p, hold: 0 };
      return { ...p, target: i, phase: p.phase === 'idle' ? 'moving' : p.phase };
    });
  };

  const reset = () => setS({ pos: 340, target: null, door: 0, phase: 'idle', hold: 0, dir: 0 });

  const curIdx = Math.max(0, Math.min(5, Math.round((340 - s.pos) / 48)));
  const carTop = s.pos - 28;
  const cwTop = 60 + (340 - s.pos);
  const rot = (340 - s.pos) * 2.4;
  const dirText = s.dir > 0 ? '↑ 上行' : s.dir < 0 ? '↓ 下行' : '— 静止';
  const phaseText = s.phase === 'moving' ? '运行中' : s.phase === 'idle' ? '待机' : s.phase === 'closing' ? '关门' : '开门';

  return (
    <Stack>
      <svg viewBox="0 0 680 400">
        <rect x="0" y="0" width="680" height="400" fill="#f8fafc" />

        {/* 井道 */}
        <rect x="50" y="10" width="220" height="382" rx="6" fill="#e9eef5" stroke="#94a3b8" strokeWidth="2" />

        {/* 楼层线与楼层号 */}
        {FY.map((fy, i) => (
          <line key={'fl' + i} x1="52" y1={fy + 28} x2="268" y2={fy + 28} stroke="#b9c4d4" strokeWidth="1" strokeDasharray="7 5" />
        ))}
        {FY.map((fy, i) => (
          <text key={'ft' + i} x="42" y={fy + 24} fontSize="11" fill="#64748b" textAnchor="end">{i + 1}F</text>
        ))}

        {/* 对重 */}
        <rect x="220" y={cwTop} width="30" height="44" rx="3" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
        <text x="235" y={cwTop + 27} fontSize="11" fill="#0f172a" textAnchor="middle">对重</text>

        {/* 曳引轮 */}
        <circle cx="177.5" cy="40" r="16" fill="#64748b" stroke="#334155" strokeWidth="2" />
        <g transform={'rotate(' + rot + ' 177.5 40)'}>
          <line x1="177.5" y1="26" x2="177.5" y2="54" stroke="#e2e8f0" strokeWidth="2" />
          <line x1="163.5" y1="40" x2="191.5" y2="40" stroke="#e2e8f0" strokeWidth="2" />
        </g>

        {/* 钢丝绳 */}
        <polyline points={'120,' + carTop + ' 120,24 235,24 235,' + cwTop} fill="none" stroke="#475569" strokeWidth="2" />

        {/* 轿厢与门 */}
        <defs>
          <clipPath id="carClip">
            <rect x="78" y={s.pos - 24} width="84" height="52" />
          </clipPath>
        </defs>
        <rect x="70" y={s.pos - 28} width="100" height="56" rx="4" fill="#ffffff" stroke="#1d4ed8" strokeWidth="2" />
        <g clipPath="url(#carClip)">
          <rect x={78 - 42 * s.door} y={s.pos - 24} width="42" height="52" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
          <rect x={120 + 42 * s.door} y={s.pos - 24} width="42" height="52" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
        </g>
        <text x="176" y={s.pos + 4} fontSize="10" fill="#1d4ed8">轿厢</text>

        {/* 控制面板 */}
        <rect x="300" y="10" width="360" height="382" rx="10" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
        <text x="322" y="42" fontSize="13" fill="#0f172a">选择楼层</text>

        {[5, 4, 3, 2, 1, 0].map((i, k) => {
          const y = 58 + k * 52;
          const isTarget = s.target === i;
          const isHere = curIdx === i;
          return (
            <g key={'btn' + i} onClick={() => clickFloor(i)}>
              <rect x="322" y={y} width="52" height="44" rx="8"
                fill={isTarget ? '#f59e0b' : isHere ? '#22c55e' : '#e2e8f0'}
                stroke="#94a3b8" strokeWidth="1" />
              <text x="348" y={y + 29} fontSize="18"
                fill={isTarget || isHere ? '#ffffff' : '#0f172a'}
                textAnchor="middle">{i + 1}</text>
            </g>
          );
        })}

        {/* 楼层显示 */}
        <rect x="400" y="58" width="132" height="98" rx="8" fill="#0f172a" />
        <text x="466" y="80" fontSize="11" fill="#94a3b8" textAnchor="middle">当前楼层</text>
        <text x="466" y="124" fontSize="38" fill="#fbbf24" textAnchor="middle">{curIdx + 1}</text>
        <text x="466" y="144" fontSize="12" fill="#e2e8f0" textAnchor="middle">{dirText}</text>

        <text x="400" y="186" fontSize="12" fill="#334155">运行状态：{phaseText}</text>
        <text x="400" y="222" fontSize="11" fill="#475569">① 按下按钮，控制系统记住目标楼层</text>
        <text x="400" y="248" fontSize="11" fill="#475569">② 电机带动曳引轮，收放钢丝绳</text>
        <text x="400" y="274" fontSize="11" fill="#475569">③ 对重反向移动，平衡轿厢重量</text>
        <text x="400" y="300" fontSize="11" fill="#475569">④ 平层后制动，开门上下客</text>
      </svg>

      <Stack row>
        <Button label="回到 1 楼" onClick={reset} />
        <Switch label="暂停动画" value={paused} onChange={setPaused} />
      </Stack>
    </Stack>
  );
}
