import { afterEach, beforeEach, expect, test, vi } from 'vitest';

let pace: typeof import('../../src/react/pace.js').pace;
let events: string[];
const at = () => Math.round(performance.now());
/** A drawing that keeps the page busy for that many milliseconds. */
const drawing = (name: string, ms: number) => () => {
  events.push(`${name} at ${at()}`);
  busy += ms;
};
let busy = 0;

beforeEach(async () => {
  vi.resetModules();
  ({ pace } = await import('../../src/react/pace.js'));
  events = [];
  busy = 0;
  vi.useFakeTimers();
  const now = performance.now.bind(performance);
  const start = now();
  vi.spyOn(performance, 'now').mockImplementation(() => now() - start + busy);
  vi.stubGlobal('document', { hidden: false });
  vi.stubGlobal('requestAnimationFrame', (done: () => void) =>
    setTimeout(done, 10),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('a drawing starts at once, and quick ones follow each other', async () => {
  pace(drawing('a', 5), 4);
  pace(drawing('b', 5), 4);
  expect(events).toEqual(['a at 0']);
  await vi.advanceTimersByTimeAsync(20);
  expect(events).toHaveLength(2);
});

test('after a slow one the page has time for everything else', async () => {
  pace(drawing('a', 100), 4);
  pace(drawing('b', 100), 1);
  pace(drawing('c', 5), 1);
  await vi.advanceTimersByTimeAsync(2000);
  const [, b, c] = events.map((event) => Number(event.split(' ')[2]));
  // `a` took 110 with its frame, and `b` starts four times as long after it.
  expect(b).toBeGreaterThanOrEqual(110 * 5);
  expect(b).toBeLessThan(110 * 5 + 20);
  expect(c).toBeGreaterThanOrEqual((b as number) + 110 * 2);
});

test('one that is cancelled does not take a turn', async () => {
  pace(drawing('a', 100), 1);
  const cancel = pace(drawing('b', 5), 1);
  pace(drawing('c', 5), 1);
  cancel();
  await vi.advanceTimersByTimeAsync(2000);
  expect(events.map((event) => event[0])).toEqual(['a', 'c']);
});

// Its timers come once a second, or once a minute.
test('does not wait for anything while the page is in the background', () => {
  vi.stubGlobal('document', { hidden: true });
  pace(drawing('a', 100), 4);
  pace(drawing('b', 5), 4);
  expect(events).toEqual(['a at 0', 'b at 100']);
});

test('goes on when there are no more frames', async () => {
  vi.stubGlobal('requestAnimationFrame', () => 0);
  pace(drawing('a', 5), 1);
  pace(drawing('b', 5), 1);
  await vi.advanceTimersByTimeAsync(500);
  expect(events).toHaveLength(2);
});
