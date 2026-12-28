const DATA = [5, 2, 8, 1, 9, 3];
const STEP_TIME = 0.6;
const BAR_W = 60;
const SLOT_W = 90;
const X0 = 85;
const BASE_Y = 290;
const UNIT_H = 20;
const LIFT = 70;

const slotX = (i) => X0 + i * SLOT_W;

const STEPS = (() => {
  const n = DATA.length;
  let arr = [...DATA];
  const steps = [{
    arr: [...arr], prevArr: null, a: -1, b: -1, swapped: false, sortedFrom: n,
    text: `初始数据：${DATA.join('、')}，按左上小右下大，逐轮把最大值换到末尾`,
  }];
  for (let pass = 0; pass < n - 1; pass++) {
    for (let j = 0; j < n - 1 - pass; j++) {
      const prev = [...arr];
      const left = prev[j], right = prev[j + 1];
      const swapped = left > right;
      if (swapped) { arr[j] = right; arr[j + 1] = left; }
      steps.push({
        arr: [...arr], prevArr: swapped ? prev : null, a: j, b: j + 1, swapped,
        sortedFrom: n - pass,
        text: swapped
          ? `比较 ${left} 和 ${right}：${left} > ${right}，交换位置`
          : `比较 ${left} 和 ${right}：顺序正确，不交换`,
      });
    }
    steps.push({
      arr: [...arr], prevArr: null, a: -1, b: -1, swapped: false,
      sortedFrom: n - 1 - pass,
      text: `第 ${pass + 1} 轮结束，${arr[n - 1 - pass]} 已经归位`,
    });
  }
  steps.push({
    arr: [...arr], prevArr: null, a: -1, b: -1, swapped: false, sortedFrom: 0,
    text: `排序完成：${arr.join('、')}`,
  });
  return steps;
})();

export default function App() {
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);

  const last = STEPS.length - 1;
  const idx = Math.min(Math.floor(t / STEP_TIME), last);
  const p = Math.min(Math.max((t - idx * STEP_TIME) / STEP_TIME, 0), 1);
  const step = STEPS[idx];
  const finished = idx === last;

  useFrame((dt) => {
    const next = Math.min(t + dt, last * STEP_TIME);
    setT(next);
    if (next >= last * STEP_TIME) setRunning(false);
  }, running);

  const colorFor = (i) => {
    if (i >= step.sortedFrom) return '#52c41a';
    if (i === step.a || i === step.b) return step.swapped ? '#fa541c' : '#faad14';
    return '#1677ff';
  };

  const bars = [];
  if (step.swapped && step.prevArr && p < 1) {
    const prev = step.prevArr;
    for (let i = 0; i < DATA.length; i++) {
      if (i === step.a || i === step.b) continue;
      bars.push({ key: i, value: prev[i], x: slotX(i), lift: 0, color: colorFor(i) });
    }
    bars.push({
      key: 'b', value: prev[step.b], lift: 0, color: '#fa541c',
      x: slotX(step.b) + (slotX(step.a) - slotX(step.b)) * p,
    });
    bars.push({
      key: 'a', value: prev[step.a], color: '#fa541c',
      x: slotX(step.a) + (slotX(step.b) - slotX(step.a)) * p,
      lift: LIFT * Math.sin(Math.PI * p),
    });
  } else {
    for (let i = 0; i < DATA.length; i++) {
      bars.push({ key: i, value: step.arr[i], x: slotX(i), lift: 0, color: colorFor(i) });
    }
  }

  const toggle = () => {
    if (running) { setRunning(false); return; }
    if (finished) setT(0);
    setRunning(true);
  };
  const reset = () => { setRunning(false); setT(0); };

  return (
    <Stack>
      <svg viewBox="0 0 680 320">
        <rect x={0} y={0} width={680} height={320} fill="#f7f9fc" rx={12} />
        <line x1={40} y1={BASE_Y} x2={640} y2={BASE_Y} stroke="#d0d8e8" strokeWidth={2} />

        {bars.map((b) => {
          const h = b.value * UNIT_H;
          const y = BASE_Y - h - b.lift;
          return (
            <g key={b.key}>
              <rect x={b.x} y={y} width={BAR_W} height={h} rx={6} fill={b.color} />
              <text x={b.x + BAR_W / 2} y={y - 10} textAnchor="middle" fontSize={20} fontWeight="bold" fill="#2c3444">
                {b.value}
              </text>
            </g>
          );
        })}

        <rect x={118} y={302} width={12} height={12} rx={3} fill="#faad14" />
        <text x={136} y={313} fontSize={13} fill="#8a93a6">比较中</text>
        <rect x={218} y={302} width={12} height={12} rx={3} fill="#fa541c" />
        <text x={236} y={313} fontSize={13} fill="#8a93a6">交换</text>
        <rect x={308} y={302} width={12} height={12} rx={3} fill="#52c41a" />
        <text x={326} y={313} fontSize={13} fill="#8a93a6">已归位</text>
        <rect x={418} y={302} width={12} height={12} rx={3} fill="#1677ff" />
        <text x={436} y={313} fontSize={13} fill="#8a93a6">未排序</text>
      </svg>

      <Stack row>
        <Button label={running ? '暂停' : (finished ? '重新开始' : '开始')} onClick={toggle} primary />
        <Button label="重置" onClick={reset} />
      </Stack>

      <Note text={step.text} tone={finished ? 'success' : 'info'} />
      <Text content={`第 ${idx} / ${last} 步`} muted />
    </Stack>
  );
}
