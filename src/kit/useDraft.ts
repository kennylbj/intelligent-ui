import { useCallback, useEffect, useRef, useState } from 'react';

/** After this long without an echo, the field shows what the program kept. */
const SETTLE_MS = 1000;
const MAX_IN_FLIGHT = 50;

/**
 * Keeps what the user is typing on screen while the value travels to the
 * sandbox and back.
 *
 * A controlled input needs its new value in the same tick. The sandbox answers
 * a few milliseconds later, and until then React would put the old value back:
 * letters typed in the middle of a text would be lost, and so would every
 * composition of an input method.
 *
 * `send(shown, value)` shows one thing and reports another, for a field that
 * can be empty while the program needs a number.
 */
export const useDraft = <Shown, Value extends Shown = Shown>(
  current: Shown,
  onChange?: (value: Value) => void,
): [Shown, (shown: Shown, value?: Value) => void] => {
  const [draft, setDraft] = useState<Shown>(current);
  const inFlight = useRef<unknown[]>([]);
  const last = useRef<{ current: Shown; sent: unknown }>({
    current,
    sent: current,
  });

  useEffect(() => {
    if (Object.is(last.current.current, current)) return;
    last.current.current = current;
    const echo = inFlight.current.findIndex((value) =>
      Object.is(value, current),
    );
    if (echo >= 0) {
      inFlight.current.splice(0, echo + 1);
    } else {
      // The program chose a value of its own.
      inFlight.current = [];
      last.current.sent = current;
      setDraft(current);
    }
  }, [current]);

  useEffect(() => {
    if (Object.is(last.current.sent, current)) return;
    const timer = setTimeout(() => {
      inFlight.current = [];
      last.current.sent = current;
      setDraft(current);
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [draft, current]);

  const send = useCallback(
    (shown: Shown, value: Value = shown as Value) => {
      inFlight.current.push(value);
      if (inFlight.current.length > MAX_IN_FLIGHT) inFlight.current.shift();
      last.current.sent = value;
      setDraft(shown);
      onChange?.(value);
    },
    [onChange],
  );

  return [draft, send];
};
