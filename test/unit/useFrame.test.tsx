// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useFrame } from '../../src/kit/index.js';

let frames: Map<number, FrameRequestCallback>;
let lastId = 0;

beforeEach(() => {
  frames = new Map();
  vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => {
    frames.set(++lastId, run);
    return lastId;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const frame = (at: number) =>
  act(() => {
    const now = [...frames.values()];
    frames.clear();
    for (const run of now) run(at);
  });

const Ball = ({ running }: { running?: boolean }) => {
  const [t, setT] = useState(0);
  useFrame((dt) => setT(t + dt), running);
  return <p>{t.toFixed(3)}</p>;
};

test('passes the seconds since the last frame, but never many', () => {
  const { container } = render(<Ball />, { wrapper: StrictMode });
  frame(1000);
  expect(container.textContent).toBe('0.000');
  frame(1020);
  expect(container.textContent).toBe('0.020');
  frame(1050);
  expect(container.textContent).toBe('0.050');
  // The page was hidden for a minute.
  frame(61_050);
  expect(container.textContent).toBe('0.150');
});

test('stops, goes on without a jump, and ends with the component', () => {
  const view = render(<Ball />);
  frame(1000);
  frame(1020);
  view.rerender(<Ball running={false} />);
  expect(frames.size).toBe(0);
  view.rerender(<Ball running />);
  frame(1090);
  expect(view.container.textContent).toBe('0.020');
  frame(1100);
  expect(view.container.textContent).toBe('0.030');
  view.unmount();
  expect(frames.size).toBe(0);
});
