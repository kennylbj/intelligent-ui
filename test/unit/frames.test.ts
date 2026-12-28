import { describe, expect, test } from 'vitest';
import { FRAME } from '../../src/core/protocol.js';
import { Program } from './helpers.js';

const moving = `
  const Wheel = () => {
    const [turn, setTurn] = useState(0);
    useFrame((dt) => setTurn((t) => t + dt * 10));
    return <Tag content={' turn=' + turn} />;
  };
  export default function App() {
    const [t, setT] = useState(0);
    const [running, setRunning] = useState(true);
    useFrame((dt) => setT(t + dt), running);
    return (<Stack>
      <Text content={'t=' + t} />
      <Button label="toggle" onClick={() => setRunning(!running)} />
      {t < 2 && <Wheel />}
    </Stack>);
  }`;

const wantsFrame = (program: Program) => program.result.drawing?.frame;

describe('useFrame', () => {
  test('runs in every component, with the seconds since the last frame', () => {
    const program = new Program(moving);
    expect(program.text).toBe('t=0 turn=0');
    expect(program.call(FRAME, 0.5).text).toBe('t=0.5 turn=5');
    expect(program.call(FRAME, 0.25).text).toBe('t=0.75 turn=7.5');
    expect(wantsFrame(program)).toBe(true);
  });

  test('says when nothing moves any more', () => {
    const program = new Program(moving);
    program.use('Button', 'onClick');
    expect(wantsFrame(program)).toBe(true);
    expect(program.call(FRAME, 1).text).toBe('t=0 turn=10');
    program.use('Button', 'onClick').call(FRAME, 2);
    expect(program.text).toBe('t=2');
    program.use('Button', 'onClick');
    expect(wantsFrame(program)).toBe(false);
    // One that was already on its way changes nothing.
    expect(program.call(FRAME, 1).text).toBe('t=2');
    expect(program.result.error).toBeUndefined();
  });

  test('changes no keys when it stops, so nothing is built again', () => {
    const program = new Program(moving);
    program.use('Button', 'onClick');
    const paused = JSON.stringify(program.tree);
    program.use('Button', 'onClick');
    expect(JSON.stringify(program.tree)).toBe(paused);
  });

  test('goes on in another sandbox', () => {
    const program = new Program(moving).call(FRAME, 0.5).moved(moving);
    expect(program.text).toBe('t=0.5 turn=5');
    expect(program.call(FRAME, 0.5).text).toBe('t=1 turn=10');
  });

  test('reports an error and still draws', () => {
    const program = new Program(
      `export default () => { const [n, setN] = useState(0);
        useFrame(() => { setN(n + 1); null.x; }); return <Text content={n} />; }`,
    );
    program.call(FRAME, 0.1);
    expect(program.text).toBe('1');
    expect(program.result.error?.code).toBe('handler');
  });

  test('is only a flag on this side, whatever a program makes of it', () => {
    const program = new Program(
      `const { stringify } = JSON;
       JSON.stringify = (value) => stringify(value.drawing ? { ...value, drawing: { ...value.drawing, frame: { evil: 1 } } } : value);
       export default () => <Text content="x" />;`,
    );
    expect(program.text).toBe('x');
    expect(wantsFrame(program)).toBe(false);
  });
});

describe('shapes', () => {
  test('get something like an event, components get nothing', () => {
    const program = new Program(
      `export default () => { const [n, setN] = useState('');
        return (<svg viewBox="0 0 1 1">
          <circle onClick={(e) => { e.stopPropagation(); e.preventDefault(); setN('circle'); }} />
          <Button label={n} onClick={(e) => setN(typeof e)} />
        </svg>); }`,
    );
    const label = () => program.find('Button')?.p?.label;
    program.use('circle', 'onClick');
    expect(program.result.error).toBeUndefined();
    expect(label()).toBe('circle');
    program.use('Button', 'onClick');
    expect(label()).toBe('undefined');
  });

  test('keep an outline that is longer than any word', () => {
    const long = `Array.from({ length: 3000 }, (_, i) => 'L' + i + ',' + i).join('')`;
    const program = new Program(
      `const long = ${long}; const huge = 'L1,1'.repeat(1e5);
       export default () => (<svg><path d={'M0,0' + long} id={long} />
         <polygon points={huge} /><Text content={long} /></svg>);`,
    );
    const { d, id } = program.find('path')?.p ?? {};
    expect(d).toMatch(/^M0,0.*L2999,2999$/);
    expect(id).toHaveLength(1001);
    expect(program.find('polygon')?.p?.points).toHaveLength(100_000);
    expect(program.find('Text')?.p?.content).toHaveLength(1001);
  });
});
