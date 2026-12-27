// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useDraft } from '../../src/kit/index.js';

type Rule = (typed: string, now: string) => string;

/** Values on their way to the program, answered one by one. */
let answers: (() => void)[] = [];
let program: { value: string; set: (value: string) => void };
let renders = 0;

const Field = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => unknown;
}) => {
  const [draft, send] = useDraft(value, onChange);
  renders++;
  return <input value={draft} onChange={(e) => send(e.target.value)} />;
};

/** A program on the other side of the sandbox. */
const Host = ({
  first = '',
  rule = (typed) => typed,
}: {
  first?: string;
  rule?: Rule;
}) => {
  const [value, set] = useState(first);
  program = { value, set };
  const onChange = (typed: string) =>
    new Promise<void>((resolve) => {
      answers.push(() => {
        set((now) => rule(typed, now));
        resolve();
      });
    });
  return <Field value={value} onChange={onChange} />;
};

const input = () => screen.getByRole<HTMLInputElement>('textbox');
const type = (value: string) =>
  fireEvent.change(input(), { target: { value } });
const answer = (count = 1) =>
  act(async () => {
    for (const next of answers.splice(0, count)) next();
  });

beforeEach(() => {
  answers = [];
  renders = 0;
});
afterEach(cleanup);

test('typing stays on screen until the program answers', async () => {
  render(<Host />);
  type('a');
  type('ab');
  expect(input().value).toBe('ab');
  await answer();
  expect(program.value).toBe('a');
  expect(input().value).toBe('ab');
  await answer();
  expect(program.value).toBe('ab');
  expect(input().value).toBe('ab');
});

test('hundreds of values in flight never make the field jump back', async () => {
  render(<Host />);
  for (let i = 1; i <= 300; i++) type('x'.repeat(i));
  for (let i = 0; i < 300; i++) {
    await answer();
    expect(input().value).toHaveLength(300);
  }
});

test('a program can refuse, limit and rewrite', async () => {
  render(
    <Host
      first="12"
      rule={(typed, now) => (typed.length > 3 ? now : typed.toUpperCase())}
    />,
  );
  type('1234');
  expect(input().value).toBe('1234');
  await answer();
  expect(input().value).toBe('12');
  // Two letters before the first answer: none is lost.
  type('a');
  type('ab');
  await answer(2);
  expect(input().value).toBe('AB');
});

test('after a refused value the program can still set that value', async () => {
  render(
    <Host first="1" rule={(typed, now) => (typed === '12' ? now : typed)} />,
  );
  type('12');
  type('1');
  await answer(2);
  act(() => program.set('12'));
  expect(input().value).toBe('12');
});

test('answers that arrive together leave nothing behind', async () => {
  render(<Host />);
  type('a');
  type('');
  type('a');
  await answer(3);
  act(() => program.set(''));
  expect(input().value).toBe('');
});

test('a failing program gives the old value back', async () => {
  const onChange = () => Promise.reject(new Error('gone'));
  render(<Field value="old" onChange={onChange} />);
  type('new');
  expect(input().value).toBe('new');
  await act(async () => {});
  expect(input().value).toBe('old');
});

test('in ordinary React code it is a controlled input', () => {
  const Plain = () => {
    const [value, set] = useState('ab');
    return (
      <Field value={value} onChange={(next) => next.length < 4 && set(next)} />
    );
  };
  render(<Plain />);
  type('abc');
  expect(input().value).toBe('abc');
  type('abcd');
  expect(input().value).toBe('abc');
});

test('a word being composed is not broken off by a refusal', async () => {
  render(
    <Host
      first="1234"
      rule={(typed, now) => (typed.length > 5 ? now : typed)}
    />,
  );
  fireEvent.compositionStart(input());
  type('1234zhong');
  await answer();
  expect(program.value).toBe('1234');
  expect(input().value).toBe('1234zhong');
  // The chosen word is short enough.
  type('1234z');
  fireEvent.compositionEnd(input());
  await answer();
  expect(input().value).toBe('1234z');

  fireEvent.compositionStart(input());
  type('1234zhong');
  await answer();
  fireEvent.compositionEnd(input());
  expect(input().value).toBe('1234z');
});

test('a new list with the same content is the same value', async () => {
  let renderCount = 0;
  const sent = vi.fn(() => Promise.resolve());
  const Choices = ({ value }: { value?: string[] }) => {
    const [draft, send] = useDraft<string[]>(value ?? [], sent);
    renderCount++;
    return (
      <button type="button" onClick={() => send([...draft, 'x'])}>
        {draft.join()}
      </button>
    );
  };
  const { rerender } = render(<Choices />);
  rerender(<Choices />);
  expect(renderCount).toBeLessThan(5);
  const button = screen.getByRole('button');
  fireEvent.click(button);
  fireEvent.click(button);
  expect(button.textContent).toBe('x,x');
  await act(async () => rerender(<Choices value={['x', 'x']} />));
  expect(button.textContent).toBe('x,x');
});

test('an empty number field can count as 0', async () => {
  const sent: number[] = [];
  const Amount = () => {
    const [value, set] = useState(5);
    const [draft, send] = useDraft<number | '', number>(value, (next) => {
      sent.push(next);
      set(next);
      return Promise.resolve();
    });
    return (
      <>
        <input
          value={draft}
          onChange={({ target }) =>
            target.value === '' ? send('', 0) : send(Number(target.value))
          }
        />
        <button type="button" onClick={() => set(7)} />
      </>
    );
  };
  render(<Amount />);
  type('');
  await act(async () => {});
  expect([input().value, sent]).toEqual(['', [0]]);
  type('3');
  await act(async () => {});
  expect([input().value, sent]).toEqual(['3', [0, 3]]);
  type('');
  await act(async () => {});
  fireEvent.click(screen.getByRole('button'));
  expect(input().value).toBe('7');
});

test('strict mode and unmounting with an answer on its way', async () => {
  const errors = vi.spyOn(console, 'error');
  const { unmount } = render(
    <StrictMode>
      <Host />
    </StrictMode>,
  );
  type('a');
  await answer();
  expect(input().value).toBe('a');
  type('ab');
  unmount();
  await answer();
  expect(errors).not.toHaveBeenCalled();
  expect(renders).toBeLessThan(20);
});
