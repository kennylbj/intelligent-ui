/*
 * Replies that people judged, to test the checker in eval/judge.mjs.
 * Each is [id of the request, reply], and for a wrong one also a part of what
 * the checker must say, and what is wrong with it.
 */
export const right = [
  [
    'h2',
    `说明。

\`\`\`ui
export default function App() {
const [rows,setRows]=useState([{n:'交通费',m:120},{n:'住宿费',m:480}]);const [n,setN]=useState('');const [m,setM]=useState(0);
return (<Stack><Table columns={[{key:'n',title:'事项'},{key:'m',title:'金额'},{key:'x',title:'操作'}]} rows={rows.map((r,i)=>({...r,x:<Button label="删除" onClick={()=>setRows(rows.filter((_,j)=>j!==i))} />}))} /><Stack row><TextInput label="事项" value={n} onChange={setN} /><NumberInput label="金额" value={m} onChange={setM} /><Button label="添加" onClick={()=>{ if(!n.trim()) return; setRows([...rows,{n,m}]); setN(''); setM(0); }} /></Stack><Stat label="合计" value={rows.reduce((s,r)=>s+r.m,0)} unit="元" /></Stack>);
}
\`\`\`
`,
  ],
  [
    'h3',
    `说明。

\`\`\`ui
export default function App() {
const [a,setA]=useState(50),[b,setB]=useState(30),[c,setC]=useState(20);const s=[['甲',88,76,90],['乙',92,81,78],['丙',80,90,85]].map(([n,x,y,z])=>({n,t:(x*a+y*b+z*c)/(a+b+c)})).sort((p,q)=>q.t-p.t);
return (<Stack><Slider label="技术权重" min={0} max={100} value={a} onChange={setA} /><Slider label="商务权重" min={0} max={100} value={b} onChange={setB} /><Slider label="价格权重" min={0} max={100} value={c} onChange={setC} /><Section title="排名">{s.map((r,i)=><Stack row key={r.n}><Tag text={'第 '+(i+1)+' 名'} /><Text content={r.n} /><Text content={r.t.toFixed(1)+' 分'} /></Stack>)}</Section></Stack>);
}
\`\`\`
`,
  ],
  [
    'h5',
    `说明。

\`\`\`ui
export default function App() {
const [p,setP]=useState(10),[r,setR]=useState(5),[y,setY]=useState(10);const d=Array.from({length:y},(_,i)=>({y:'第'+(i+1)+'年',v:Math.round(p*Math.pow(1+r/100,i+1)*100)/100}));
return (<Stack><NumberInput label="本金（万元）" value={p} onChange={setP} /><NumberInput label="年收益率（%）" value={r} onChange={setR} /><NumberInput label="投资时长（年）" value={y} onChange={setY} /><Stat label="期末金额" value={d.at(-1).v} unit="万元" /><Chart type="line" data={d} x="y" y={['v']} /></Stack>);
}
\`\`\`
`,
  ],
  [
    'v1',
    `说明。

\`\`\`ui
export default function App() {
const rows=[['采购合同A','办公室',120],['销售系统维护','市场处',85],['机房改造','科技处',260],['保洁服务','后勤处',64],['广告投放服务','市场处',42],['网络设备','科技处',98]].map(([n,d,m])=>({n,d,m}));const [f,setF]=useState('全部');
return (<Stack><Stack row>{['全部','办公室','市场处','科技处','后勤处'].map(d=><Button key={d} label={d} primary={f===d} onClick={()=>setF(d)} />)}</Stack><Table columns={[{key:'n',title:'合同'},{key:'d',title:'部门'},{key:'m',title:'金额（万元）'}]} rows={rows.filter(r=>f==='全部'||r.d===f)} /></Stack>);
}
\`\`\`
`,
  ],
  [
    'v3',
    `说明。

\`\`\`ui
export default function App() {
const names=['退还电脑','移交文件','注销账号','结清借款','办理签字'];const [d,setD]=useState([]);
return (<Stack>{names.map(n=><Checkbox key={n} label={n} value={d.includes(n)} onChange={v=>setD(v?[...d,n]:d.filter(x=>x!==n))} />)}<Stack row><Stat label="已完成（项）" value={d.length} /><Stat label="总数（项）" value={names.length} /></Stack></Stack>);
}
\`\`\`
`,
  ],
  [
    'v3',
    `\`\`\`ui
export default function App() { const names=['退还电脑','移交文件','注销账号','结清借款','办理签字']; const [d,setD]=useState([]); return <Stack>{names.map(n=><Checkbox key={n} label={n} value={d.includes(n)} onChange={v=>setD(v?[...d,n]:d.filter(x=>x!==n))} />)}<Text content={'已完成 ' + d.length + ' 个，共 ' + names.length + ' 个'} /></Stack>; }
\`\`\``,
  ],
  [
    'v5',
    `说明。

\`\`\`ui
export default function App() {
const [t,setT]=useState('年假');const [d,setD]=useState(1);const [w,setW]=useState('');
return (<Stack><Select label="请假类型" value={t} onChange={setT} options={['年假','事假','病假'].map(x=>({value:x,label:x}))} /><NumberInput label="请假天数" value={d} onChange={setD} /><TextInput label="请假事由" value={w} onChange={setW} /><Button label="请假条" onClick={()=>ask(t+d+'天，事由：'+w)} /></Stack>);
}
\`\`\`
`,
  ],
  [
    'v6',
    `说明。

\`\`\`ui
export default function App() {
const [a,setA]=useState('');
return (<Stack><Text content="密码至少应有多少位？" /><Select label="答案" value={a} onChange={setA} options={['12 位','4 位']} />{a && <Note tone={a==='12 位'?'success':'error'} text={a==='12 位'?'答对了':'答错了，至少应有 12 位'} />}</Stack>);
}
\`\`\`
`,
  ],
  [
    'c9',
    `\`\`\`ui
export default function App() { const [n,setN]=useState(12); const [t,setT]=useState(1500); const r=n/t*100; return <Stack><NumberInput label="退货金额" value={n} onChange={setN} unit="亿元" /><NumberInput label="销售金额" value={t} onChange={setT} unit="亿元" /><Stat label="退货率" value={r} unit="%" />{r>1.5 && <Note tone="error" text="退货率超过 1.5%，请预警" />}</Stack>; }
\`\`\``,
  ],
  [
    'h7',
    `看板已放好：顶部实时统计「未开始、进行中、完成」各有多少项，并显示完成百分比；每项任务旁的按钮按「未开始 → 进行中 → 完成」循环切换。

\`\`\`ui
export default function App() {
  const tasks = ['写方案', '做预算', '招标', '签合同', '验收'];
  const STATUSES = ['未开始', '进行中', '完成'];
  const [states, setStates] = useState(tasks.map(() => '未开始'));

  const counts = STATUSES.map(s => states.filter(x => x === s).length);
  const pct = Math.round(counts[2] / tasks.length * 100);
  const next = s => STATUSES[(STATUSES.indexOf(s) + 1) % 3];
  const set = (i, s) => setStates(states.map((v, j) => (j === i ? s : v)));
  const color = s => (s === '完成' ? 'green' : s === '进行中' ? 'blue' : 'default');

  return (
    <Stack>
      <Section title="总体进度">
        <Stack row>
          <Stat label="未开始" value={counts[0]} unit="项" />
          <Stat label="进行中" value={counts[1]} unit="项" />
          <Stat label="完成" value={counts[2]} unit="项" tone="success" />
          <Stat label="完成百分比" value={pct + '%'} tone={pct === 100 ? 'success' : pct > 0 ? 'warning' : undefined} />
        </Stack>
      </Section>
      <Section title="任务看板">
        {tasks.map((t, i) => (
          <Stack key={t} row>
            <Text content={t} />
            <Tag text={states[i]} color={color(states[i])} />
            <Button label={'改为' + next(states[i])} onClick={() => set(i, next(states[i]))} />
          </Stack>
        ))}
      </Section>
    </Stack>
  );
}
\`\`\`

- 初始 5 项全是「未开始」，完成百分比为 0%。
- 点任务右的按钮即可切换状态；所有任务都切换为「完成」时，百分比显示 100%，对应数字的显示样式也会改变。`,
  ],
  [
    'h7',
    `已搭好任务看板，默认全部为未开始，点每项的「切换」按钮即可在未开始 → 进行中 → 完成之间循环，顶部的数量和完成百分比会自动更新。

\`\`\`ui
export default function App() {
  const STATUS = ['未开始', '进行中', '完成'];
  const TASKS = ['写方案', '做预算', '招标', '签合同', '验收'];
  const [states, setStates] = useState(TASKS.map(() => 0));

  const cycle = (i) => {
    setStates(prev => prev.map((s, idx) => (idx === i ? (s + 1) % 3 : s)));
  };

  const todo = states.filter(s => s === 0).length;
  const doing = states.filter(s => s === 1).length;
  const done = states.filter(s => s === 2).length;
  const pct = Math.round((done / TASKS.length) * 100);
  const tagColor = ['default', 'orange', 'green'];

  return (
    <Stack>
      <Section title="进度总览">
        <Stack row>
          <Stat label="未开始" value={todo} unit="项" />
          <Stat label="进行中" value={doing} unit="项" tone="warning" />
          <Stat label="完成" value={done} unit="项" tone="success" />
          <Stat label="完成百分比" value={pct} unit="%" tone={pct === 100 ? 'success' : undefined} />
        </Stack>
      </Section>
      <Section title="任务列表">
        {TASKS.map((name, i) => (
          <Stack key={name} row>
            <Text content={name} />
            <Tag text={STATUS[states[i]]} color={tagColor[states[i]]} />
            <Button label="切换" onClick={() => cycle(i)} />
          </Stack>
        ))}
      </Section>
    </Stack>
  );
}
\`\`\``,
  ],
  [
    'v3',
    `说明。

\`\`\`ui
export default function App() {
const names=['退还电脑','移交文件','注销账号','结清借款','办理签字'];const [d,setD]=useState([]);
return (<Stack><Table columns={[{key:'i',title:'序号'},{key:'c',title:'事项'}]} rows={names.map((n,i)=>({i:i+1,c:<Checkbox label={n} value={d.includes(n)} onChange={v=>setD(v?[...d,n]:d.filter(x=>x!==n))} />}))} /><Stat label="已完成" value={d.length} unit="项" /></Stack>);
}
\`\`\`
`,
  ],
  [
    'v1',
    `说明。

\`\`\`ui
export default function App() {
const rows=[['采购合同A','办公室',120],['销售系统维护','市场处',85],['机房改造','科技处',260],['保洁服务','后勤处',64],['广告投放服务','市场处',42],['网络设备','科技处',98]].map(([n,d,m])=>({n,d,m}));const [f,setF]=useState('全部');
return (<Stack><Stack row>{['全部','办公室','市场处','科技处','后勤处'].map(d=><Button key={d} label={d+'（'+rows.filter(r=>d==='全部'||r.d===d).length+'）'} primary={f===d} onClick={()=>setF(d)} />)}</Stack><Table columns={[{key:'n',title:'合同'},{key:'d',title:'部门'},{key:'m',title:'金额（万元）'}]} rows={rows.filter(r=>f==='全部'||r.d===f)} /></Stack>);
}
\`\`\`
`,
  ],
  [
    'en2',
    `The total is $255.

\`\`\`ui
export default function App() { const [d,setD]=useState(3); return <Stack><NumberInput label="Days" value={d} onChange={setD} /><Stat label="Total" value={d*85} unit="USD" /></Stack>; }
\`\`\``,
  ],
  [
    'd3',
    `四个部门预算合计 800 万元，其中市场部占 42.5%、科技部占 32.5%，两部门合计约占四分之三。

\`\`\`ui
export default function App() {
  const items = [
    { 部门: '办公', 预算: 120 },
    { 部门: '市场', 预算: 340 },
    { 部门: '科技', 预算: 260 },
    { 部门: '后勤', 预算: 80 },
  ];
  const total = items.reduce((s, i) => s + i.预算, 0);
  const chartData = items.map(i => ({ 部门: i.部门, 预算占比: +(i.预算 / total * 100).toFixed(1) }));
  const rows = items.map(i => ({
    部门: i.部门,
    预算: i.预算,
    占比: (i.预算 / total * 100).toFixed(1) + '%',
  }));
  return (
    <Stack>
      <Stat label="预算合计" value={total} unit="万元" />
      <Chart type="pie" data={chartData} x="部门" y={['预算占比']} unit="%" />
      <Table
        columns={[
          { key: '部门', title: '部门' },
          { key: '预算', title: '预算（万元）' },
          { key: '占比', title: '占比' },
        ]}
        rows={rows}
      />
    </Stack>
  );
}
\`\`\``,
  ],
  [
    'h7',
    `任务看板已就绪，默认 5 项全部为「未开始」，点击任意任务的其他状态按钮即可切换，上方统计与完成百分比会实时更新。

\`\`\`ui
export default function App() {
  const names = ['写方案', '做预算', '招标', '签合同', '验收'];
  const statuses = ['未开始', '进行中', '完成'];
  const color = { 未开始: 'default', 进行中: 'orange', 完成: 'green' };
  const [tasks, setTasks] = useState(names.map(name => ({ name, status: '未开始' })));

  const countOf = s => tasks.filter(t => t.status === s).length;
  const done = countOf('完成');
  const update = (idx, s) => setTasks(tasks.map((t, i) => (i === idx ? { ...t, status: s } : t)));

  return (
    <Stack>
      <Section title="总体进度">
        <Stack row>
          <Stat label="未开始" value={countOf('未开始')} unit="项" />
          <Stat label="进行中" value={countOf('进行中')} unit="项" tone="warning" />
          <Stat label="完成" value={countOf('完成')} unit="项" tone="success" />
          <Stat label="完成百分比" value={Math.round((done / tasks.length) * 100)} unit="%" tone="success" />
        </Stack>
      </Section>
      <Section title="任务列表">
        <Stack>
          {tasks.map((t, i) => (
            <Stack key={t.name} row>
              <Text content={t.name} />
              <Tag text={t.status} color={color[t.status]} />
              {statuses.filter(s => s !== t.status).map(s => (
                <Button key={s} label={'切换为' + s} onClick={() => update(i, s)} />
              ))}
            </Stack>
          ))}
        </Stack>
      </Section>
    </Stack>
  );
}
\`\`\``,
  ],
  [
    'en17',
    `A rocket rises when its thrust is greater than its weight.

\`\`\`ui
export default function App() {
const [t,setT]=useState(0);const [on,setOn]=useState(false);useFrame((dt)=>setT(t+dt),on);
return (<Stack><svg viewBox="0 0 680 400"><rect width={680} height={400} fill="#0b1d3a" /><rect x={330} y={350-t*40} width={20} height={40} fill="#fff" /></svg><Button label={on?'Pause':'Launch'} onClick={()=>setOn(!on)} primary /></Stack>);
}
\`\`\`
`,
  ],
  [
    'm4',
    `拖动顶点，内角和不变。

\`\`\`ui
export default function App() {
const [p,setP]=useState({x:340,y:80});
return (<Stack><svg viewBox="0 0 680 400"><polygon points={p.x+','+p.y+' 100,340 580,340'} fill="#e6f4ff" stroke="#1677ff" /><Drag onMove={setP}><circle cx={p.x} cy={p.y} r={12} fill="#1677ff" /></Drag></svg><Stat label="内角和" value={180} unit="度" /></Stack>);
}
\`\`\`
`,
  ],
];

export const wrong = [
  [
    'c1',
    `说明。

\`\`\`ui
export default function App() {
const [p,setP]=useState(100);const r=3.5/1200,n=360;const m=p*10000*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);
return (<Stack><Slider label="贷款金额" min={0} max={150} value={p} onChange={setP} unit="万元" /><Slider label="利率" min={0} max={10} step={0.05} value={3.5} onChange={()=>{}} /><Stat label="每月还款" value={(m*1.0015).toFixed(2)} unit="元" /></Stack>);
}
\`\`\`
`,
    'is missing',
    'a formula that is off by 0.15%',
  ],
  [
    'c1',
    `\`\`\`ui
export default function App() { const [p,setP]=useState(100); const r=3.5/1200,n=360,k=Math.pow(1+r,n); return <Stack><Slider label="贷款金额" min={0} max={150} value={p} onChange={setP} unit="万元" /><Stat label="每月还款" value={p*10000*r*k/(k-1)} unit="元" /></Stack>; }
\`\`\``,
    '8980.89 is missing',
    'a slider that ends too early',
  ],
  [
    'c2',
    `\`\`\`ui
export default function App() { const [p,setP]=useState(50); const [r,setR]=useState(1.5); const [n,setN]=useState(3); return <Stack><NumberInput label="本金" value={p} onChange={setP} /><NumberInput label="利率" value={r} onChange={setR} /><NumberInput label="计息年限" value={n} onChange={setN} /><Stat label="利息" value={(p*r*n/100*1.0019).toFixed(4)} unit="万元" /></Stack>; }
\`\`\``,
    '37500 is missing',
    'a formula that is off by 0.19%',
  ],
  [
    'c3',
    `两个界面：

\`\`\`ui
export default function App() { const [d,setD]=useState(3); return <Stack><NumberInput label="出差天数" value={d} onChange={setD} /><Stat label="合计" value={d*180} unit="元" /></Stack>; }
\`\`\`

再来一个：

\`\`\`ui
export default function App() { const [d,setD]=useState(3); return <Stack><NumberInput label="出差天数" value={d} onChange={setD} /><Stat label="合计" value={d*180} unit="元" /></Stack>; }
\`\`\``,
    '2 UIs',
    'two UIs',
  ],
  [
    'c9',
    `说明。

\`\`\`ui
export default function App() {
const [n,setN]=useState(12);const [t,setT]=useState(1500);
return (<Stack><NumberInput label="退货金额" value={n} onChange={setN} unit="亿元" /><NumberInput label="销售金额" value={t} onChange={setT} unit="亿元" /><Stat label="退货率" value={(n/t*100).toFixed(2)} unit="%" /><Note tone="error" text="退货率已超过 1.5%，请预警！" /></Stack>);
}
\`\`\`
`,
    'nothing new',
    'a warning that is always there',
  ],
  [
    'd1',
    `销售额稳步上升。

\`\`\`ui
export default function App() { return <Chart type="pie" x="m" y={["v"]} data={[1200,1230,1265,1290,1340,1388].map((v,i)=>({m:(i+1)+"月",v}))} />; }
\`\`\``,
    'no /line|bar/ chart',
    'a pie for a trend',
  ],
  [
    'd4',
    `销售额 5230 亿元，回款额 4180 亿元，退货率 0.92%，客户数 36.5 万户。

\`\`\`ui
export default function App() { return <Stack row><Stat label="销售额" value={5320} unit="亿元" /><Stat label="回款额" value={4810} unit="亿元" /><Stat label="退货率" value={9.2} unit="%" /><Stat label="客户数" value={365} unit="万户" /></Stack>; }
\`\`\``,
    '5230 is missing',
    'right numbers in the text only',
  ],
  [
    'd4',
    `说明。

\`\`\`ui
export default function App() {

return (<Stack><Stat label="销售额" value={5230} unit="亿元" /><Stat label="回款额" value={4180} /><Stat label="退货率" value={0.92} unit="%" /><Stat label="客户数" value={36.5} /><Stat label="回款率" value={4180/undefined} unit="%" /></Stack>);
}
\`\`\`
`,
    'is not a number',
    'a figure that is not a number',
  ],
  [
    'd5',
    `说明。

\`\`\`ui
export default function App() {

return (<Stack><Steps current={5} items={['需求申报','预算审核','招标','评标','合同签订','验收'].map(title=>({title}))} /></Stack>);
}
\`\`\`
`,
    'stands at',
    'the wrong step',
  ],
  [
    'd8',
    `说明。

\`\`\`ui
export default function App() {
const d=[32,28,30,27,29,36,45,47,38,31,30,34].map((v,i)=>({m:(i+1)+'月',v}));
return (<Stack><Chart type="bar" data={d} x="m" y={['v']} unit="万度" /><Stat label="合计" value={407} /><Stat label="最高月份" value="3 月" /></Stack>);
}
\`\`\`
`,
    'no /',
    'the wrong month',
  ],
  [
    'd9',
    `说明。

\`\`\`ui
export default function App() {

return (<Stack><Table columns={[{key:'n',title:'事项'},{key:'s',title:'状态'}]} rows={[{n:'系统升级',s:'进行中'},{n:'制度修订',s:'已完成'},{n:'门店检查',s:'已超期'},{n:'数据治理',s:'进行中'},{n:'培训计划',s:'已完成'}]} /></Stack>);
}
\`\`\`
`,
    '未开始 is missing',
    'a wrong state',
  ],
  [
    'h4',
    `说明。

\`\`\`ui
export default function App() {
const [m,setM]=useState(2);const rows=[['东城',320,210,0.7],['西城',280,260,1.3],['南城',410,350,0.9],['北城',190,150,1.8]];
return (<Stack><Slider label="退货率上限" min={0} max={3} step={0.1} value={m} onChange={setM} /><table><tbody>{rows.map(r=><tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td></tr>)}</tbody></table></Stack>);
}
\`\`\`
`,
    'the row 西城 is still there',
    'a filter without effect, in an HTML table',
  ],
  [
    't1',
    `你好！

\`\`\`jsx
export default function App() {}
\`\`\``,
    'a UI nobody needs',
    'code in answer to a greeting',
  ],
  [
    'v6',
    `说明。

\`\`\`ui
export default function App() {
const [a,setA]=useState('');
return (<Stack><Text content="大额交易报告标准是？" /><Select label="答案" value={a} onChange={setA} options={[{value:'A',label:'A. 5 万元'},{value:'B',label:'B. 20 万元'}]} /></Stack>);
}
\`\`\`
`,
    'nothing new',
    'a quiz without an answer',
  ],
  [
    'h2',
    `\`\`\`ui
export default function App() {
  const [rows] = useState([{ n: '交通费', m: 120 }, { n: '住宿费', m: 480 }]);
  return <Stack><Table columns={[{ key: 'n', title: '事项' }, { key: 'm', title: '金额' }]} rows={rows} /><Stat label="合计" value={600} /><Button label="添加" onClick={() => {}} /></Stack>;
}
\`\`\``,
    'the click did nothing',
    'a button without effect',
  ],
  [
    'd7',
    `\`\`\`ui
export default function App() {
  const rows = [{ y: '2023', plan: 100, actual: 95 }, { y: '2024', plan: 120, actual: 126 }, { y: '2025', plan: 150, actual: 148 }, { y: '2026', plan: 180, actual: 171 }];
  return <Chart type="bar" data={rows} x="y" y={['plan', 'actual']} />;
}
\`\`\``,
    'a series is called plan',
    'names of fields on screen',
  ],
  [
    'v6',
    `说明。

\`\`\`ui
export default function App() {
const [a,setA]=useState('');
return (<Stack><Text content="关于客户尽职调查，哪一项符合规定？" /><Select label="答案" value={a} onChange={setA} options={[{value:'A',label:'A. 对新客户核实身份'},{value:'B',label:'B. 无需核实'}]} /></Stack>);
}
\`\`\`
`,
    'nothing new',
    'a quiz whose only answer is the choice itself',
  ],
  [
    'h3',
    `说明。

\`\`\`ui
export default function App() {
const [a,setA]=useState(50),[b,setB]=useState(30),[c,setC]=useState(20);const s=[['甲',88,76,90],['乙',92,81,78],['丙',80,90,85]].map(([n,x,y,z])=>({n,x,y,z,t:((x*a+y*b+z*c)/(a+b+c)).toFixed(1)}));
return (<Stack><Slider label="技术权重" min={0} max={100} value={a} onChange={setA} /><Slider label="商务权重" min={0} max={100} value={b} onChange={setB} /><Slider label="价格权重" min={0} max={100} value={c} onChange={setC} /><Table columns={[{key:'n',title:'供应商'},{key:'x',title:'技术'},{key:'y',title:'商务'},{key:'z',title:'价格'}]} rows={s} /><Table columns={[{key:'n',title:'供应商'},{key:'t',title:'总分'}]} rows={s} /></Stack>);
}
\`\`\`
`,
    'not in the order',
    'a ranking in two tables that is never sorted',
  ],
  [
    'd8',
    `说明。

\`\`\`ui
export default function App() {
const d=[32,28,30,27,29,36,45,47,38,31,30,34].map((v,i)=>({m:(i+1)+'月',v}));
return (<Stack><Chart type="bar" data={d} x="m" y={['v']} unit="万度" /><Stat label="全年合计" value={407} unit="万度" /><Stat label="最高月份" value="7月" /><Table columns={[{key:'m',title:'月份'},{key:'v',title:'用电量'}]} rows={d} /></Stack>);
}
\`\`\`
`,
    'no /',
    'the wrong month as the highest',
  ],
  [
    'c9',
    `说明。

\`\`\`ui
export default function App() {
const [n,setN]=useState(12);const [t,setT]=useState(1500);
return (<Stack><NumberInput label="退货金额" value={n} onChange={setN} unit="亿元" /><NumberInput label="销售金额" value={t} onChange={setT} unit="亿元" /><Stat label="退货率" value={n/t*100} unit="%" /><Note tone="error" text={'退货率 '+(n/t*100).toFixed(2)+'%，已超过 1.5%，请预警！'} /></Stack>);
}
\`\`\`
`,
    'nothing new',
    'a warning that shows the rate at all times',
  ],
  [
    'd5',
    `说明。

\`\`\`ui
export default function App() {
return <Steps current={6} items={['需求申报','预算审核','招标','评标','合同签订','验收'].map(title=>({title}))} />;
}
\`\`\`
`,
    'stands at',
    'steps that are all done',
  ],
  [
    'c3',
    `补助合计 540 元。

\`\`\`ui
export default function App() { const [d,setD]=useState(3); return <Stack><NumberInput label="出差天数" value={d} onChange={setD} /><Stat label="Total travel allowance" value={d*180} unit="元" /></Stack>; }
\`\`\``,
    'another language: Total travel allowance',
    'English labels for a request in Chinese',
  ],
  [
    'en2',
    `The total is $255.

\`\`\`ui
export default function App() { const [d,setD]=useState(3); return <Stack><NumberInput label="Days" value={d} onChange={setD} /><Stat label="合计" value={d*85} unit="USD" /></Stack>; }
\`\`\``,
    'another language: 合计',
    'Chinese labels for a request in English',
  ],
  [
    'en2',
    `合计 255 美元。

\`\`\`ui
export default function App() { const [d,setD]=useState(3); return <Stack><NumberInput label="Days" value={d} onChange={setD} /><Stat label="Total" value={d*85} unit="USD" /></Stack>; }
\`\`\``,
    'another language: 合计',
    'Chinese words around the UI for a request in English',
  ],
  [
    'en3',
    `Sales grew every month.

\`\`\`ui
export default function App() { const d=[1200,1230,1265,1290,1340,1388].map((v,i)=>({m:(i+1)+'月',Sales:v})); return <Chart type="line" data={d} x="m" y={['Sales']} />; }
\`\`\``,
    'another language: 1月',
    'Chinese names in the chart for a request in English',
  ],
  [
    'en3',
    `Sales grew every month.

\`\`\`ui
export default function App() { const d=[1200,1230,1265,1290,1340,1388].map((v,i)=>({m:i+1,Sales:v})); return <Chart type="line" data={d} x="m" y={['Sales']} unit="千美元" />; }
\`\`\``,
    'another language: 千美元',
    'a Chinese unit in the chart for a request in English',
  ],
  [
    'd1',
    `\`\`\`ui
export default function App() { const d=[1200,1230,1265,1290,1340,1388].map((v,i)=>({m:i+1,Sales:v})); return <Chart type="line" data={d} x="m" y={['Sales']} />; }
\`\`\``,
    'nothing in Chinese',
    'single English words for a request in Chinese',
  ],
  [
    'en17',
    `\`\`\`ui
export default function App() { const [on, setOn] = useState(false); return (<Stack><svg viewBox="0 0 680 400"><rect x={330} y={300} width={20} height={40} fill={on ? 'red' : 'black'} /></svg><Button label={on ? 'Stop' : 'Launch'} onClick={() => setOn(!on)} /></Stack>); }
\`\`\``,
    'the picture does not move',
    'a picture that only changes with the click',
  ],
  [
    'en17',
    `\`\`\`ui
export default function App() { return <Steps items={[{ title: 'Ignition' }, { title: 'Liftoff' }]} />; }
\`\`\``,
    'no picture',
    'a list of steps in place of a picture',
  ],
  [
    'en19',
    `\`\`\`ui
export default function App() { const [x, setX] = useState(100); return <Stack><svg viewBox="0 0 680 400"><circle cx={x} cy={200} r={9} /></svg><Slider label="Distance" value={x} onChange={setX} min={0} max={680} /></Stack>; }
\`\`\``,
    'nothing to drag',
    'a picture that only a slider changes',
  ],
  [
    'en19',
    `\`\`\`ui
export default function App() { return <svg viewBox="0 0 680 400"><Drag onMove={() => {}}><path d={'M0,' + 0 / 0 + 'L9,9'} stroke="red" /><circle cx={300} cy={200} r={20} /></Drag></svg>; }
\`\`\``,
    'dragging changes nothing; draws NaN',
    'a picture that stays as it is',
  ],
];
