/*
 * Drawing a large UI keeps the page's thread busy for up to a second. While a
 * reply grows that would come again with every few letters, and a page can hold
 * many UIs. So they take turns, and after each drawing the page gets some time
 * for everything else, in proportion to what the drawing took.
 */

/** Below this many milliseconds nobody notices. */
const QUICK = 50;

interface Turn {
  draw: () => void;
  /** Free time after the drawing, as a multiple of what it took. */
  rest: number;
}

const waiting: Turn[] = [];
let isBusy = false;

/** Resolves after the next frame, or soon if the page went out of sight. */
const frame = (): Promise<void> =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, 200);
    requestAnimationFrame(() => {
      clearTimeout(timer);
      setTimeout(resolve);
    });
  });

const next = async (): Promise<void> => {
  if (isBusy) return;
  isBusy = true;
  for (let turn = waiting.shift(); turn; turn = waiting.shift()) {
    const start = performance.now();
    turn.draw();
    // Nobody waits for a page in the background, and its timers are slow.
    if (document.hidden) continue;
    await frame();
    const took = performance.now() - start;
    if (took > QUICK) {
      await new Promise((resolve) => setTimeout(resolve, took * turn.rest));
    }
  }
  isBusy = false;
};

/** Draws when it is this one's turn. Returns a function that cancels it. */
export const pace = (draw: () => void, rest: number): (() => void) => {
  const turn = { draw, rest };
  waiting.push(turn);
  void next();
  return () => {
    const i = waiting.indexOf(turn);
    if (i >= 0) waiting.splice(i, 1);
  };
};
