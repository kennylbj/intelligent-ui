import { LIMITS } from '../core/limits.js';

/**
 * Calls `each` before every frame of the page, with the seconds since the last
 * one. When it returns a promise, the next frame waits for that. Returns a
 * function that ends it.
 */
export const startFrames = (each: (dt: number) => unknown): (() => void) => {
  let isRunning = true;
  let last: number | undefined;
  let id = 0;
  const next = () => {
    if (isRunning) id = requestAnimationFrame(run);
  };
  const run = (now: number) => {
    // A hidden page has no frames. What moves goes on from where it was.
    const dt = Math.min((now - (last ?? now)) / 1000, LIMITS.frame);
    last = now;
    const done = dt > 0 ? each(dt) : undefined;
    if (done instanceof Promise) void done.then(next, next);
    else next();
  };
  next();
  return () => {
    isRunning = false;
    cancelAnimationFrame(id);
  };
};
