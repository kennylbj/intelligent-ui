import { useCallback, useEffect, useRef, useState } from 'react';

/** The field in which an input method is composing a word, if any. */
let composing: Node | null = null;
let watching = false;

const watchComposition = () => {
  if (watching || typeof document === 'undefined') return;
  watching = true;
  const listen = (type: string, target: (event: Event) => Node | null) =>
    document.addEventListener(
      type,
      (event) => {
        composing = target(event);
      },
      true,
    );
  listen('compositionstart', (event) => event.target as Node);
  listen('compositionend', () => null);
};

// A field that is removed while composing never reports the end.
const isComposing = () => composing?.isConnected ?? false;

const same = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) ||
  (Array.isArray(a) &&
    Array.isArray(b) &&
    a.length === b.length &&
    a.every((item, i) => Object.is(item, b[i])));

interface Draft<Shown, Value> {
  shown: Shown;
  value: Value;
  /** The program hasn't answered yet, so its value is still the old one. */
  waiting: boolean;
  /** Changing the field now would break off the word being composed. */
  composing: boolean;
}

export interface SendDraft<Shown, Value extends Shown> {
  (value: Value): void;
  /** Shows one thing and reports another. */
  (shown: Shown, value: Value): void;
}

/**
 * Keeps what the user is typing on screen while the value travels to the
 * sandbox and back.
 *
 * A controlled input needs its new value in the same tick. The sandbox answers
 * a few milliseconds later, and until then React would put the old value back:
 * letters typed in the middle of a text would be lost, and so would every word
 * of an input method.
 *
 * The renderer's `onChange` returns a promise that resolves when the answer is
 * drawn. From then on the program's value counts, so a program can still
 * refuse, limit or rewrite what was typed. Without a promise the value counts
 * at once, which is how a controlled input works in ordinary React code.
 *
 * `send(shown, value)` is for a field that can look different from what the
 * program gets, such as an empty number field that counts as 0.
 */
export const useDraft = <Shown, Value extends Shown = Shown>(
  current: Shown,
  onChange?: (value: Value) => unknown,
): [Shown, SendDraft<Shown, Value>] => {
  const [draft, setDraft] = useState<Draft<Shown, Value> | null>(null);
  const latest = useRef(0);

  useEffect(watchComposition, []);

  const held = draft?.composing ?? false;
  useEffect(() => {
    if (!held) return;
    const release = () =>
      setDraft((now) => now && { ...now, composing: isComposing() });
    document.addEventListener('compositionend', release);
    return () => document.removeEventListener('compositionend', release);
  }, [held]);

  const send = useCallback(
    (...args: [Value] | [Shown, Value]) => {
      const shown = args[0];
      const value = args.length === 2 ? args[1] : args[0];
      const turn = ++latest.current;
      const answer = onChange?.(value) as PromiseLike<unknown> | undefined;
      const waiting = typeof answer?.then === 'function';
      setDraft({ shown, value, waiting, composing: isComposing() });
      if (!waiting) return;
      const done = () => {
        if (turn !== latest.current) return;
        setDraft((now) => now && { ...now, waiting: false });
      };
      answer.then(done, done);
    },
    [onChange],
  );

  if (!draft) return [current, send];
  if (draft.waiting || draft.composing || same(draft.value, current)) {
    return [draft.shown, send];
  }
  // The program decided on another value: the draft is over.
  setDraft(null);
  return [current, send];
};
