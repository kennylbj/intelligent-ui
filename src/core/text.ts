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
