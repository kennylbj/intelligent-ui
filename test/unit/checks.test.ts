import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';

const CHINESE = '\u4e2d\u6587';
const scripts = path.resolve(import.meta.dirname, '../../scripts');
// Like a fresh machine: no settings from the developer's own git config.
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
};
let repo = '';

const git = (...args: string[]) =>
  execFileSync(
    'git',
    ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args],
    { cwd: repo, env },
  );
const write = (file: string, text: string) => {
  mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
  writeFileSync(path.join(repo, file), text);
};
const run = (script: string, ...args: string[]) =>
  spawnSync('node', [`scripts/${script}`, ...args], {
    cwd: repo,
    env,
    encoding: 'utf8',
  });

beforeEach(() => {
  repo = mkdtempSync(path.join(tmpdir(), 'iui-checks-'));
  cpSync(scripts, path.join(repo, 'scripts'), { recursive: true });
  git('init', '-q');
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

test('Chinese is found in any text file and in file names', () => {
  expect(run('check-english.mjs').status).toBe(0);
  write('test/data/ok.ts', CHINESE);
  write('src/locale/zh/ok.ts', CHINESE);
  write('picture.png', `\0${CHINESE}`);
  expect(run('check-english.mjs').status).toBe(0);

  write('caf\u00e9.md', CHINESE);
  write('LICENSE', `one\n${CHINESE}`);
  write(`docs/${CHINESE}.txt`, 'text');
  const { status, stderr } = run('check-english.mjs');
  expect(status).toBe(1);
  expect(stderr).toContain('caf\u00e9.md:1');
  expect(stderr).toContain('LICENSE:2');
  expect(stderr).toContain(`docs/${CHINESE}.txt: the file name`);
});

test('the hook looks at what is committed, not at the folder', () => {
  write('a.ts', `// ${CHINESE}`);
  git('add', 'a.ts');
  write('a.ts', '// fine');
  expect(run('check-english.mjs', '--staged').status).toBe(1);
  git('add', 'a.ts');
  write('notes.md', CHINESE);
  expect(run('check-english.mjs', '--staged').status).toBe(0);
});

test.each([
  ['a plain message', 'feat: add x', 0],
  ['Chinese in the body', `feat: add x\n\n${CHINESE}`, 1],
  ['a merge', `Merge branch 'side'\n\n${CHINESE}`, 1],
  ['a co-author', 'fix: y\n\nCo-Authored-By: A <a@example.com>', 1],
  ['a comment of git', `feat: add x\n# ${CHINESE}`, 0],
  [
    'the diff of a verbose commit',
    `feat: add x\n# ------------------------ >8 ------------------------\n+${CHINESE}`,
    0,
  ],
])('commit messages: %s', (_, message, status) => {
  write('message', message);
  expect(run('check-message.mjs', 'message').status).toBe(status);
});

test('the history is checked as well', () => {
  git('commit', '-q', '--allow-empty', '-m', 'feat: a');
  expect(run('check-message.mjs', '--history').status).toBe(0);
  git('commit', '-q', '--allow-empty', '-m', CHINESE);
  expect(run('check-message.mjs', '--history').status).toBe(1);
});
