import { LIMITS } from './limits.js';

/** Text that no line can break in: no spaces, and nothing from East Asia. */
const WORD = /[^\s\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\ufe30-\uffef]+/g;

const shorten = (text: string, length: number): string =>
  text.length > length ? `${text.slice(0, length)}\u2026` : text;

/**
 * Text that a page can lay out in time. Cutting twice changes nothing, but
 * texts that are joined have to be cut again.
 */
export const cutText = (text: string): string =>
  text.length > LIMITS.word
    ? shorten(
        text.replace(WORD, (word) => shorten(word, LIMITS.word)),
        LIMITS.text,
      )
    : text;

/**
 * Letters that a component could make of its data, with the names of fields
 * and the places in lists for what it puts in between.
 */
export const lettersIn = (
  value: unknown,
  inElement: (element: unknown) => number,
): number => {
  if (typeof value !== 'object' || value === null) return String(value).length;
  if ('$el' in value) return inElement(value.$el);
  return Object.entries(value).reduce(
    (sum, [name, item]) => sum + name.length + lettersIn(item, inElement),
    0,
  );
};

/** Characters that nobody can see, or that change the order of the others. */
const INVISIBLE =
  /[\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}]/gu;

/**
 * Text for the user's message box. The user reads it and sends it, so it must
 * not hold anything that can't be seen there: hidden characters, or lines
 * pushed out of view.
 */
export const visibleText = (text: string, length: number): string =>
  text
    .slice(0, length * 2)
    .replace(/\r\n?/g, '\n')
    .replace(INVISIBLE, (char) => (char === '\n' || char === '\t' ? char : ''))
    // The empty pattern of Braille looks like a space.
    .replaceAll('\u2800', ' ')
    .replace(/[^\S\n]{9,}/g, ' ')
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .slice(0, length)
    // The cut may have split a character in two.
    .replace(/[\uD800-\uDBFF]$/, '')
    .trim();
