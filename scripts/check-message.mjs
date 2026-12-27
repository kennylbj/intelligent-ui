// Two rules for every commit message, including the ones commitlint skips
// (merges, reverts, fixups): all in English, and no Co-Authored-By trailer.
//
//   node scripts/check-message.mjs <file>      the message being written
//   node scripts/check-message.mjs --history   every commit
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { CJK } from './cjk.mjs';

const problems = (message) =>
  [
    CJK.test(message) && 'write the whole commit message in English',
    /^co-authored-by:/im.test(message) && 'do not add a Co-Authored-By trailer',
  ].filter(Boolean);

/** Without git's comments, and without the diff of `git commit --verbose`. */
const written = (text) =>
  text
    .split(/^# -+ >8 -+$/m)[0]
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .join('\n');

const target = process.argv[2];
const messages =
  target === '--history'
    ? execFileSync('git', ['log', '--format=%B%x00'], {
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
      }).split('\0')
    : [written(readFileSync(target, 'utf8'))];

let failed = false;
for (const message of messages) {
  for (const problem of problems(message)) {
    failed = true;
    console.error(`${message.trim().split('\n')[0]}\n  ${problem}`);
  }
}
process.exit(failed ? 1 : 0);
