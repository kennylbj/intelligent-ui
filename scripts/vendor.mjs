// Packs the package for projects that keep it as a file.
//
//   node scripts/vendor.mjs [--tarball <folder>]... [--guide <file>]...
//
// Each folder gets the tarball in place of an older one, and each file the
// guide of the same build, so that they never get out of step.
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    tarball: { type: 'string', multiple: true, default: [] },
    guide: { type: 'string', multiple: true, default: [] },
  },
});
const root = path.resolve(import.meta.dirname, '..');

// Packing builds first.
const made = mkdtempSync(path.join(tmpdir(), 'pack-'));
execFileSync('pnpm', ['pack', '--pack-destination', made], {
  cwd: root,
  stdio: ['ignore', 'ignore', 'inherit'],
});
const [tarball] = readdirSync(made);
const isOurs = (file) => /^kennylbj-intelligent-ui-.*\.tgz$/.test(file);
if (!tarball || !isOurs(tarball)) throw new Error('Nothing was packed');
const packed = readFileSync(path.join(made, tarball));
rmSync(made, { recursive: true });

// pnpm goes on with the old package when only the content of the file changed.
const isOther = (file) =>
  existsSync(file) && !readFileSync(file).equals(packed);
const other = values.tarball
  .map((folder) => path.join(folder, tarball))
  .find(isOther);
if (other) {
  console.error(
    `${other} has the same version but other content. Raise the version in package.json first.`,
  );
  process.exit(1);
}

for (const folder of values.tarball) {
  mkdirSync(folder, { recursive: true });
  for (const old of readdirSync(folder).filter(isOurs)) {
    rmSync(path.join(folder, old));
  }
  writeFileSync(path.join(folder, tarball), packed);
  console.log(path.join(folder, tarball));
}
for (const file of values.guide) {
  copyFileSync(path.join(root, 'dist/guide.zh.md'), file);
  console.log(file);
}
