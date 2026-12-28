import { useEffect, useRef } from 'react';
import { startFrames } from './frames.js';

/**
 * The `useFrame` of the sandbox for ordinary React code. Calls `each` before
 * every frame while `running` is true, with the seconds since the last one.
 */
export const useFrame = (
  each: (dt: number) => void,
  running: boolean = true,
): void => {
  const latest = useRef(each);
  useEffect(() => {
    latest.current = each;
  });
  useEffect(() => {
    if (!running) return;
    return startFrames((dt) => {
      latest.current(dt);
    });
  }, [running]);
};
