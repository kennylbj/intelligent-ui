// Comments, docs and test names are in English. Chinese is allowed only as
// data: locale files, recorded replies, evaluation requests and test data.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const ALLOWED = [
  /(^|\/)locale\/zh\//,
  /^fixtures\//,
  /^eval\/requests\//,
  /^test\/data\//,
];
const TEXT = /\.(ts|tsx|js|mjs|cjs|jsx|json|md|yml|yaml|css|html|sh)$/;
const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;

const files = execFileSync(
  'git',
  ['ls-files', '--cached', '--others', '--exclude-standard'],
  { encoding: 'utf8' },
)
  .split('\n')
  .filter((file) => TEXT.test(file) || file.startsWith('.husky/'))
  .filter((file) => !ALLOWED.some((pattern) => pattern.test(file)));

const found = [];
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue; // Deleted but not yet committed.
  }
  text.split('\n').forEach((line, i) => {
    if (CJK.test(line))
      found.push(`${file}:${i + 1}: ${line.trim().slice(0, 80)}`);
  });
}

if (found.length > 0) {
  console.error('Chinese text outside the data folders:\n');
  console.error(found.join('\n'));
  process.exit(1);
}
