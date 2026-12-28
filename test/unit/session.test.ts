import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  type Failure,
  type Node,
  PROTOCOL,
  type ToWorker,
} from '../../src/core/protocol.js';
import { WorkerPool } from '../../src/react/pool.js';
import { Session, type SessionOptions } from '../../src/react/session.js';

/** Answers when told to, with a drawing that repeats the request. */
class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: { message: string }) => void) | null = null;
  ended = false;
  readonly got: ToWorker[] = [];

  constructor() {
    FakeWorker.all.push(this);
  }
  postMessage(message: ToWorker) {
    this.got.push(message);
  }
  terminate() {
    this.ended = true;
  }
  ready(protocol: number = PROTOCOL) {
    this.onmessage?.({ data: { type: 'ready', protocol } });
  }
  get last(): ToWorker {
    const message = this.got.at(-1);
    if (!message) throw new Error('Nothing was sent');
    return message;
  }
  draw(
    tree: Node,
    more: {
      asks?: string[];
      error?: Failure;
      state?: string | null;
      lossy?: boolean;
      frame?: boolean;
    } = {},
  ) {
    const {
      asks = [],
      error,
      state = `state of ${tree}`,
      lossy = false,
      frame = false,
    } = more;
    const drawing = { tree, state, lossy, asks, frame };
    this.onmessage?.({ data: { id: this.last.id, drawing, error } });
  }
  fail(error: Failure) {
    this.onmessage?.({ data: { id: this.last.id, error } });
  }
}

const worker = () => FakeWorker.all.at(-1) as FakeWorker;
let events: string[];

const open = (options: Partial<SessionOptions> = {}) =>
  new Session({
    names: ['Text'],
    createWorker: () => new FakeWorker() as unknown as Worker,
    onDrawing: (tree) => events.push(`draw ${tree}`),
    onBroken: ({ code }, source) => events.push(`broken ${code} ${source}`),
    onError: ({ code }) => events.push(`error ${code}`),
    onAsk: (text) => events.push(`ask ${text}`),
    pool: new WorkerPool(1),
    ...options,
  });

/** A session that has drawn its first source. */
const opened = (options?: Partial<SessionOptions>) => {
  const session = open(options);
  session.load('one', { fresh: true });
  worker().ready();
  worker().draw('A');
  events = [];
  return session;
};

beforeEach(() => {
  vi.useFakeTimers();
  FakeWorker.all = [];
  events = [];
});
afterEach(() => vi.useRealTimers());

const failure: Failure = { code: 'render', message: 'x' };

describe('loading', () => {
  test('starts a Worker with the first source only', () => {
    const session = open();
    expect(FakeWorker.all).toHaveLength(0);
    session.load('one', { fresh: true });
    expect(worker().got).toHaveLength(0);
    worker().ready();
    expect(worker().last).toMatchObject({
      type: 'load',
      source: 'one',
      names: ['Text'],
      state: null,
      fresh: true,
    });
    worker().draw('A');
    expect(events).toEqual(['draw A']);
  });

  test('skips versions that are out of date', () => {
    const session = open();
    session.load('one', { fresh: true });
    session.load('two');
    worker().ready();
    session.load('three');
    session.load('four');
    worker().draw('B');
    worker().draw('D');
    expect(
      worker().got.map((message) => 'source' in message && message.source),
    ).toEqual(['two', 'four']);
  });

  test('a broken version keeps the one before', async () => {
    const session = opened();
    session.load('two');
    worker().fail(failure);
    const done = session.call('h', [], true);
    expect(worker().last).toMatchObject({ type: 'call', handler: 'h' });
    worker().draw('A2');
    await done;
    expect(events).toEqual(['draw A2']);
    session.complete();
    worker().fail(failure);
    expect(events).toEqual(['draw A2', 'broken render two']);
  });
});

describe('another program', () => {
  test('starts without the state of the one before', () => {
    const session = opened();
    session.load('other', { fresh: true });
    expect(worker().last).toMatchObject({ state: null, fresh: true });
  });

  test('stays another one until something of it is drawn', () => {
    const session = opened();
    session.load('oth', { fresh: true });
    worker().fail(failure);
    session.load('other');
    expect(worker().last).toMatchObject({ source: 'other', fresh: true });
    worker().draw('B');
    session.load('other, longer');
    expect(worker().last).toMatchObject({ fresh: false });
  });

  test('is not forgotten when a longer version takes its place', () => {
    const session = opened();
    session.load('two');
    session.load('oth', { fresh: true });
    session.load('other');
    worker().draw('A');
    expect(worker().last).toMatchObject({ source: 'other', fresh: true });
  });
});

describe('calls', () => {
  test('resolve when drawn, one after the other', async () => {
    const session = opened();
    const order: string[] = [];
    void session.call('a', [1], true).then(() => order.push('a'));
    void session.call('b', [2], true).then(() => order.push('b'));
    expect(worker().got).toHaveLength(2);
    worker().draw('B');
    await Promise.resolve();
    expect(order).toEqual(['a']);
    worker().draw('C');
    await Promise.resolve();
    expect(order).toEqual(['a', 'b']);
    expect(events).toEqual(['draw B', 'draw C']);
  });

  test('of a dragged slider are merged, clicks are not', async () => {
    const session = opened();
    const calls = [
      session.call('s', [1], false),
      session.call('s', [2], false),
      session.call('s', [3], false),
      session.call('b', [], true),
      session.call('b', [], true),
      session.call('s', [4], false),
    ];
    for (const tree of 'BCDEF') worker().draw(tree);
    await Promise.all(calls);
    const sent = worker().got.slice(1);
    expect(sent.map((message) => 'args' in message && message.args[0])).toEqual(
      [1, 3, undefined, undefined, 4],
    );
  });

  test('of a dragged element are merged as well', () => {
    const session = opened();
    for (const x of [1, 2, 3]) void session.call('d', [{ x, y: 0 }], false);
    // Any other object is a value of its own.
    for (const x of [4, 5]) void session.call('d', [{ x }], false);
    for (const tree of 'BCDE') worker().draw(tree);
    const sent = worker().got.slice(1);
    expect(sent.map((message) => 'args' in message && message.args)).toEqual([
      [{ x: 1, y: 0 }],
      [{ x: 3, y: 0 }],
      [{ x: 4 }],
      [{ x: 5 }],
    ]);
  });

  test('say whether they failed', async () => {
    const session = opened();
    const good = session.call('a', [], true);
    worker().draw('B');
    expect(await good).toBe(false);
    const bad = session.call('a', [], true);
    worker().draw('C', { error: failure });
    expect(await bad).toBe(true);
    const endless = session.call('a', [], true);
    vi.advanceTimersByTime(2000);
    expect(await endless).toBe(true);
    session.close();
    expect(await session.call('a', [], true)).toBe(true);
  });

  test('pass on that the program wants a frame', () => {
    const wanted: boolean[] = [];
    const session = opened({
      onDrawing: (_tree, _isNew, frame) => wanted.push(frame),
    });
    void session.call('a', [], true);
    worker().draw('B', { frame: true });
    void session.call('a', [], true);
    worker().draw('C');
    expect(wanted).toEqual([false, true, false]);
  });

  test('of a switch are not merged: each one turns it over', () => {
    const session = opened();
    for (const on of [true, false, true]) void session.call('s', [on], false);
    for (const tree of 'BCD') worker().draw(tree);
    expect(worker().got).toHaveLength(4);
  });

  test('only a click may ask, and only once', () => {
    const session = opened();
    void session.call('a', [], false);
    worker().draw('B', { asks: ['typed'] });
    void session.call('a', [], true);
    worker().draw('C', { asks: ['one', 'two'] });
    session.load('two');
    worker().draw('D', { asks: ['loaded'] });
    expect(events).toEqual(['draw B', 'draw C', 'ask two', 'draw D']);
  });

  // A program that broke out of the sandbox could send anything.
  test('ask for nothing that the user could not see', () => {
    const session = opened();
    void session.call('a', [], true);
    worker().draw('B', {
      asks: [`one\u202e two\u200b${'\n'.repeat(50)}three`],
    });
    void session.call('a', [], true);
    worker().draw('C', { asks: ['\u200b'] });
    expect(events).toEqual(['draw B', 'ask one two\n\nthree', 'draw C']);
  });

  test('a Worker that says it is ready again changes nothing', () => {
    const session = opened();
    void session.call('a', [], true);
    const count = worker().got.length;
    worker().ready();
    worker().ready(PROTOCOL + 1);
    expect(worker().got).toHaveLength(count);
    // The time for the answer still runs.
    vi.advanceTimersByTime(2000);
    expect(events).toEqual(['error timeout']);
  });

  test('report an error and still draw', async () => {
    const session = opened();
    const done = session.call('a', [], true);
    worker().draw('B', { error: failure });
    await done;
    expect(events).toEqual(['draw B', 'error render']);
  });
});

describe('suspending', () => {
  test('waits until a moving picture is off the screen', () => {
    const pool = new WorkerPool(1);
    const first = opened({ pool });
    first.moving = true;
    const second = open({ pool });
    second.load('other', { fresh: true });
    void first.call('frame', [0.1], false);
    worker().draw('B');
    expect(FakeWorker.all).toHaveLength(1);
    first.moving = false;
    expect(FakeWorker.all).toHaveLength(2);
    expect(FakeWorker.all[0]?.ended).toBe(true);
  });

  test('gives the Worker to another one and comes back with the state', async () => {
    const pool = new WorkerPool(1);
    const first = opened({ pool });
    const firstWorker = worker();
    const second = open({ pool });
    second.load('other', { fresh: true });
    expect(firstWorker.ended).toBe(true);
    worker().ready();

    const done = first.call('a', [7], true);
    expect(FakeWorker.all).toHaveLength(2);
    worker().draw('X');
    expect(FakeWorker.all).toHaveLength(3);
    worker().ready();
    expect(worker().last).toMatchObject({
      type: 'load',
      source: 'one',
      state: 'state of A',
      fresh: false,
    });
    events = [];
    worker().draw('A');
    // Coming back is no news.
    expect(events).toEqual([]);
    expect(worker().last).toMatchObject({ type: 'call', args: [7] });
    worker().draw('B');
    await done;
    expect(events).toEqual(['draw B']);
  });

  test('a new source after a pause starts from the saved state', () => {
    const pool = new WorkerPool(1);
    const first = opened({ pool });
    const second = open({ pool });
    second.load('other', { fresh: true });
    worker().ready();
    worker().draw('X');
    first.load('one, longer');
    worker().ready();
    expect(worker().last).toMatchObject({
      source: 'one, longer',
      state: 'state of A',
      fresh: false,
    });
  });
});

test.each([
  ['too large', { state: null }],
  ['not plain data', { lossy: true }],
])('a UI whose state is %s is the last to lose its Worker', (_, more) => {
  const pool = new WorkerPool(2);
  opened({ pool }).call('a', [], true);
  worker().draw('B', more);
  const [unsaved] = FakeWorker.all;
  opened({ pool });
  const saved = worker();
  open({ pool }).load('other', { fresh: true });
  expect([unsaved?.ended, saved.ended]).toEqual([false, true]);
});

describe('a state that does not fit', () => {
  test('is given up when the UI comes back, with the click that waited', async () => {
    const pool = new WorkerPool(1);
    const first = opened({ pool });
    open({ pool }).load('other', { fresh: true });
    worker().ready();
    worker().draw('X');
    const done = first.call('a', [], true);
    worker().ready();
    events = [];
    worker().fail(failure);
    expect(worker().last).toMatchObject({ source: 'one', fresh: true });
    worker().draw('A');
    await done;
    expect(worker().last).toMatchObject({ type: 'load' });
    expect(events).toEqual(['draw A']);
    first.call('b', [], true);
    expect(worker().last).toMatchObject({ type: 'call', handler: 'b' });
  });

  test('is given up for the last version only', () => {
    const session = opened();
    session.load('two');
    worker().fail(failure);
    session.load('three');
    worker().fail(failure);
    expect(worker().got).toHaveLength(3);
    session.load('four', { final: true });
    worker().fail(failure);
    expect(worker().last).toMatchObject({ source: 'four', fresh: true });
    worker().draw('B');
    expect(events).toEqual(['draw B']);
  });

  test.each([
    ['before its last version was sent', 0],
    ['while its last version is drawn', 1],
    ['after its last version has failed', 2],
  ])('is given up for a reply that ends %s', (_, when) => {
    const session = opened();
    session.load('two');
    session.load('three');
    if (when > 0) worker().draw('A2');
    if (when > 1) worker().fail(failure);
    session.complete();
    if (when === 0) worker().draw('A2');
    if (when < 2) worker().fail(failure);
    expect(worker().last).toMatchObject({ source: 'three', fresh: true });
    worker().draw('B');
    session.complete();
    expect(events).toEqual(['draw A2', 'draw B']);
    expect(worker().got).toHaveLength(4);
  });

  test('is kept when the last version is not even a program', () => {
    const session = opened();
    session.load('two');
    worker().fail({ code: 'compile', message: 'x' });
    expect(events).toEqual([]);
    session.complete();
    expect(worker().got).toHaveLength(2);
    expect(events).toEqual(['broken compile two']);
  });

  test('is not to blame when it fails without it too', () => {
    const session = opened();
    session.load('two', { final: true });
    worker().fail(failure);
    worker().fail(failure);
    expect(worker().got).toHaveLength(3);
    expect(events).toEqual(['broken render two']);
  });
});

test('an answer with nothing in it does not go round in circles', async () => {
  const pool = new WorkerPool(1);
  const first = opened({ pool });
  open({ pool }).load('other', { fresh: true });
  worker().ready();
  worker().draw('X');
  const done = first.call('a', [], true);
  worker().ready();
  worker().onmessage?.({ data: { id: worker().last.id } });
  await done;
  expect(worker().got).toHaveLength(1);
  expect(events.at(-1)).toBe('broken sandbox null');
});

describe('a Worker that does not answer', () => {
  test('is replaced, and the UI goes on from its last state', async () => {
    const session = opened();
    const done = session.call('loop', [], true);
    vi.advanceTimersByTime(1100);
    expect(worker().ended).toBe(true);
    await done;
    expect(events).toEqual(['error timeout']);
    void session.call('a', [], true);
    worker().ready();
    expect(worker().last).toMatchObject({ source: 'one', state: 'state of A' });
    worker().draw('A');
    worker().draw('B');
    expect(events).toEqual(['error timeout', 'draw B']);
  });

  test('is given up the second time', async () => {
    const session = opened();
    void session.call('loop', [], true);
    vi.advanceTimersByTime(1100);
    const done = session.call('loop', [], true);
    worker().ready();
    worker().draw('A');
    vi.advanceTimersByTime(1100);
    await done;
    expect(events).toEqual(['error timeout', 'broken timeout null']);
    await session.call('a', [], true);
    session.load('two');
    expect(FakeWorker.all).toHaveLength(2);
  });

  test('is counted again from zero once an action has worked', async () => {
    const session = opened();
    for (let i = 0; i < 4; i++) {
      void session.call('loop', [], true);
      if (!worker().got.length) worker().ready();
      if (i > 0) worker().draw('A');
      vi.advanceTimersByTime(1100);
      void session.call('fine', [], true);
      worker().ready();
      worker().draw('A');
      worker().draw('B');
    }
    expect(events).not.toContain('broken timeout null');
  });

  test('gives another program a new start', () => {
    const session = opened();
    for (let i = 0; i < 2; i++) {
      void session.call('loop', [], true);
      if (i > 0) {
        worker().ready();
        worker().draw('A');
      }
      vi.advanceTimersByTime(1100);
    }
    expect(events.at(-1)).toBe('broken timeout null');
    session.load('other', { fresh: true });
    worker().ready();
    worker().draw('C');
    expect(events.at(-1)).toBe('draw C');
  });

  test('is not blamed for an answer that arrives in time', () => {
    const session = opened();
    session.load('two');
    vi.advanceTimersByTime(900);
    worker().draw('B');
    vi.advanceTimersByTime(5000);
    expect(events).toEqual(['draw B']);
  });
});

describe('a Worker that cannot be used', () => {
  test.each<[string, () => void]>([
    ['reports an error', () => worker().onerror?.({ message: 'no' })],
    ['never gets ready', () => vi.advanceTimersByTime(11_000)],
    ['speaks another version', () => worker().ready(PROTOCOL + 1)],
  ])('because it %s', async (_, happen) => {
    const session = open();
    session.load('one', { fresh: true });
    const call = session.call('a', [], true);
    happen();
    await call;
    expect(worker().ended).toBe(true);
    expect(events).toEqual(['broken sandbox null']);
  });

  test('because it cannot be created', () => {
    const session = open({
      createWorker: () => {
        throw new Error('blocked');
      },
    });
    session.load('one', { fresh: true });
    expect(events).toEqual(['broken sandbox null']);
  });
});

test('closing settles all calls and frees the place', async () => {
  const pool = new WorkerPool(1);
  const session = opened({ pool });
  const calls = [session.call('a', [], true), session.call('b', [], true)];
  const other = open({ pool });
  other.load('other', { fresh: true });
  session.close();
  await Promise.all(calls);
  expect(FakeWorker.all).toHaveLength(2);
  expect(FakeWorker.all[0]?.ended).toBe(true);
});
