// Installs the packed tarball into small projects that resolve packages in
// different ways, and runs each project's `check` script.
//
//   node test/consumers/run.mjs [name ...]
import { spawn } from 'node:child_process';
import {
  cpSync,
  globSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const here = import.meta.dirname;
const root = path.resolve(here, '../..');
const wanted = process.argv.slice(2);
const known = readdirSync(here, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const unknown = wanted.filter((name) => !known.includes(name));
if (unknown.length > 0) {
  console.error(
    `No such project: ${unknown.join(', ')}. There is ${known.join(', ')}.`,
  );
  process.exit(1);
}
const names = wanted.length > 0 ? wanted : known;

const run = (command, args, cwd) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: { ...process.env, CI: '1' },
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', (chunk) => {
        output += chunk;
      });
    }
    child.on('error', reject);
    child.on('close', (code) =>
      code === 0
        ? resolve(output)
        : reject(new Error(`${command} ${args.join(' ')}\n${output}`)),
    );
  });

const work = mkdtempSync(path.join(tmpdir(), 'iui-consumers-'));
let failed = false;
try {
  await run('pnpm', ['pack', '--pack-destination', work], root);
  const tarball = path.join(work, globSync('*.tgz', { cwd: work })[0]);

  const check = async (name) => {
    const dir = path.join(work, name);
    cpSync(path.join(here, name), dir, { recursive: true });
    const manifest = path.join(dir, 'package.json');
    const json = JSON.parse(readFileSync(manifest, 'utf8'));
    json.dependencies['@kennylbj/intelligent-ui'] = `file:${tarball}`;
    writeFileSync(manifest, JSON.stringify(json));
    await run(
      'pnpm',
      ['install', '--ignore-workspace', '--prefer-offline', '--no-lockfile'],
      dir,
    );
    await run('pnpm', ['run', 'check'], dir);
  };

  const results = await Promise.allSettled(names.map(check));
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      console.log(`ok   ${names[i]}`);
    } else {
      failed = true;
      console.log(`FAIL ${names[i]}\n${result.reason.message}`);
    }
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
