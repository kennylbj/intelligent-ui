import { execFileSync } from 'node:child_process';
import { cpSync, globSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { guestForEsbuild } from './guest-plugin.mjs';

const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);

const ENTRIES = ['core', 'kit', 'react', 'antd', 'guide'];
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
  // `react/index.js` and the chunks look for the Worker two folders up.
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
    // There is no Worker to find in Node.
    define: { 'import.meta.url': 'undefined' },
  }),
  // One file that runs as a module and as a classic worker.
  build({
    ...shared,
    entryPoints: { worker: 'src/sandbox/worker.ts' },
    outdir: 'dist',
    format: 'iife',
    minify: true,
    plugins: [guestForEsbuild],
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

const { guide } = await import('../dist/esm/guide/index.js');
writeFileSync('dist/guide.zh.md', guide);
