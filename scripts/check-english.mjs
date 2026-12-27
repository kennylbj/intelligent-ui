// Comments, docs, test names and file names are in English. Chinese is allowed
// only as data: locale files, recorded replies, evaluation requests, test data.
//
//   node scripts/check-english.mjs            all files
//   node scripts/check-english.mjs --staged   what is about to be committed
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { CJK } from './cjk.mjs';

const ALLOWED = [
  /(^|\/)locale\/zh\//,
  /^fixtures\//,
  /^eval\/requests\//,
  /^test\/data\//,
];

const staged = process.argv.includes('--staged');
const git = (...args) =>
  execFileSync('git', args, { maxBuffer: 64 * 1024 * 1024 });

const files = git(
  ...(staged
    ? ['diff', '--cached', '--name-only', '--diff-filter=d', '-z']
    : ['ls-files', '--cached', '--others', '--exclude-standard', '-z']),
)
  .toString()
  .split('\0')
  .filter((file) => file && !ALLOWED.some((pattern) => pattern.test(file)));

const read = (file) => {
  if (staged) return git('show', `:${file}`);
  try {
    return readFileSync(file);
  } catch {
    return Buffer.alloc(0); // Deleted but not yet committed.
  }
};

const found = [];
for (const file of files) {
  if (CJK.test(file)) found.push(`${file}: the file name`);
  const content = read(file);
  if (content.includes(0)) continue; // Not a text file.
  content
    .toString()
    .split('\n')
    .forEach((line, i) => {
      if (CJK.test(line)) {
        found.push(`${file}:${i + 1}: ${line.trim().slice(0, 80)}`);
      }
    });
}

if (found.length > 0) {
  console.error('Chinese text outside the data folders:\n');
  console.error(found.join('\n'));
  process.exit(1);
}
