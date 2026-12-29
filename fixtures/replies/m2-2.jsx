const INIT = [5, 2, 8, 1, 9, 3];
const BAR_W = 56, UNIT_W = 80, UNIT_H = 26, BASE_X = 112, BASE_Y = 340;
const N = INIT.length;

function makeState() {
  return {
    arr: INIT.slice(), i: 0, j: 0, hl: [-1, -1], swapped: false,
    done: false, cmp: 0, swp: 0, note: '点击“开始”，逐步比较相邻的两个数'
  };
}

export default function App() {
  const [st, setSt] = useState(makeState);
  const [xs, setXs] = useState(() => Object.fromEntries(INIT.map((v, k) => [v, BASE_X + k * UNIT_W])));
  const [running, setRunning] = useState(false);
  const acc = useRef(0);

  const advance = () => {
    setSt(s => {
      if (s.done) return s;
      const n = s.arr.length;
      const a = s.arr.slice();
      const j = s.j;
      const left = a[j], right = a[j + 1];
      const sw = left > right;
      if (sw) { a[j] = right; a[j + 1] = left; }
      const i = s.i;
      let ni = i, nj = j + 1, done = false;
      if (j >= n - 2 - i) {
        if (i >= n - 2) { done = true; } else { ni = i + 1; nj = 0; }
      }
      return {
        arr: a, i: ni, j: nj, hl: [j, j + 1], swapped: sw, done,
        cmp: s.cmp + 1, swp: s.swp + (sw ? 1 : 0),
        note: left + (sw ? ' > ' : ' < ') + right + (sw ? '，交换' : '，不动')
      };
    });
  };

  useFrame((dt) => {
    setXs(prev => {
      const next = {};
      st.arr.forEach((v, k) => {
        const target = BASE_X + k * UNIT_W;
        const cur = prev[v] === undefined ? target : prev[v];
        const d = target - cur;
        next[v] = Math.abs(d) < 0.5 ? target : cur + d * Math.min(1, dt * 12);
      });
      return next;
    });
    if (st.done) {
      const settled = st.arr.every((v, k) => Math.abs((xs[v] ?? 0) - (BASE_X + k * UNIT_W)) < 1);
      if (settled) setRunning(false);
      return;
    }
    acc.current += dt;
    if (acc.current >= 0.55) { acc.current = 0; advance(); }
  }, running);

  const reset = () => {
    setRunning(false);
    acc.current = 0;
    setSt(makeState());
    setXs(Object.fromEntries(INIT.map((v, k) => [v, BASE_X + k * UNIT_W])));
  };

  const onPrimary = () => {
    if (st.done) { reset(); setRunning(true); return; }
    setRunning(r => !r);
  };

  return (
    <Stack>
      <svg viewBox="0 0 680 400">
        <rect x={0} y={0} width={680} height={400} fill="var(--ui-panel)" />
        <text x={90} y={40} fontSize={14} fill="var(--ui-muted)">
          第 {Math.min(st.i + 1, N - 1)} 轮 / 共 {N - 1} 轮
        </text>
        <text x={590} y={40} fontSize={15} textAnchor="end" fill="var(--ui-ink)">
          {st.done ? '排序完成！' : st.note}
        </text>
        <line x1={90} y1={BASE_Y} x2={590} y2={BASE_Y} stroke="var(--ui-line)" strokeWidth={2} />
        {st.arr.map((v, k) => {
          const x = xs[v] === undefined ? BASE_X + k * UNIT_W : xs[v];
          const h = v * UNIT_H;
          const y = BASE_Y - h;
          const sorted = st.done || k >= st.arr.length - st.i;
          const cmp = !st.done && (k === st.hl[0] || k === st.hl[1]);
          const fill = sorted ? 'var(--ui-good)'
            : cmp ? (st.swapped ? 'var(--ui-warn)' : 'var(--ui-accent)')
            : 'var(--ui-muted)';
          return (
            <g key={v}>
              <rect x={x} y={y} width={BAR_W} height={h} rx={8} fill={fill} />
              <text x={x + BAR_W / 2} y={y - 10} fontSize={19} fontWeight={700} textAnchor="middle" fill="var(--ui-ink)">{v}</text>
              <text x={x + BAR_W / 2} y={BASE_Y + 24} fontSize={12} textAnchor="middle" fill="var(--ui-muted)">{k + 1}</text>
            </g>
          );
        })}
      </svg>
      <Stack row>
        <Button label={st.done ? '重新开始' : running ? '暂停' : '开始'} onClick={onPrimary} primary />
        <Button label="重置" onClick={reset} />
      </Stack>
      <Stack row>
        <Stat label="比较次数" value={st.cmp} />
        <Stat label="交换次数" value={st.swp} />
      </Stack>
      <Progress label="已排到末尾的元素" value={st.done ? N : st.i} max={N} unit="个" tone="success" />
    </Stack>
  );
}
