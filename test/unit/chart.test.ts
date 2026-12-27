import { expect, test } from 'vitest';
import { wrap } from '../../src/antd/chartOption.js';

/** Ten pixels for every character. */
const lines = (name: string, room: number) =>
  wrap(name, room, (text) => 10 * text.length).split('\n');

test.each([
  ['a name that fits', 'one two', 70, ['one two']],
  ['words', 'North-East region 12', 100, ['North-East', 'region 12']],
  [
    'words with a hyphen',
    'North-East region',
    60,
    ['North-', 'East', 'region'],
  ],
  ['a word that is too long', 'abcdefgh ij', 50, ['abcde', 'fgh', 'ij']],
  [
    'text without spaces',
    '\u4e00\u4e8c\u4e09\u56db\u4e94',
    20,
    ['\u4e00\u4e8c', '\u4e09\u56db', '\u4e94'],
  ],
  ['too much text', 'abcdefghij', 20, ['ab', 'cd', 'ef', 'gh\u2026']],
  ['nothing', '', 20, ['']],
])('breaks %s into lines', (_, name, room, expected) => {
  expect(lines(name, room)).toEqual(expected);
});
