import { execFileSync } from 'node:child_process';
import { cpSync, globSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);

const ENTRIES = ['core', 'kit'];
const external = ['react', 'react-dom', 'antd', 'echarts'];

const shared = {
  bundle: true,
  target: 'chrome105',
  jsx: 'automatic',
  charset: 'utf8',
  logLevel: 'error',
  loader: { '.md': 'text' },
};

rmSync('dist', { recursive: true, force: true });

const entryPoints = Object.fromEntries(
  ENTRIES.map((name) => [`${name}/index`, `src/${name}/index.ts`]),
);
const libraryExternal = external.flatMap((name) => [name, `${name}/*`]);

await Promise.all([
  build({
    ...shared,
    entryPoints,
    outdir: 'dist/esm',
    format: 'esm',
    splitting: true,
    chunkNames: 'chunks/[name]-[hash]',
    external: libraryExternal,
  }),
  // CommonJS for Jest and older Node tools. `import()` becomes `require()`,
  // which those run without extra flags.
  build({
    ...shared,
    entryPoints,
    outdir: 'dist/cjs',
    format: 'cjs',
    platform: 'node',
    external: libraryExternal,
    supported: { 'dynamic-import': false },
  }),
]);

execFileSync('pnpm', ['exec', 'tsc', '-p', 'tsconfig.build.json'], {
  stdio: 'inherit',
});

// The same declarations, seen as CommonJS by TypeScript.
for (const file of globSync('dist/esm/**/*.d.ts')) {
  const target = file.replace(/^dist\/esm/, 'dist/cjs');
  mkdirSync(path.dirname(target), { recursive: true });
  cpSync(file, target);
}
writeFileSync('dist/cjs/package.json', '{ "type": "commonjs" }\n');
