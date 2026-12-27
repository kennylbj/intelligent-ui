// Bundles the test pages against dist/ and serves them.
//
//   node test/browser/serve.mjs <port>
import { readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';

const here = import.meta.dirname;
const dist = path.resolve(here, '../../dist');

const { outputFiles } = await build({
  entryPoints: [`${here}/page/sandbox.tsx`, `${here}/page/direct.tsx`],
  bundle: true,
  write: false,
  outdir: '/pages',
  format: 'esm',
  splitting: true,
  jsx: 'automatic',
  target: 'chrome105',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'error',
});
const files = new Map(outputFiles.map((file) => [file.path, file.contents]));

const html = (name) =>
  `<!doctype html><meta charset="utf-8"><body><div id="root" style="width:760px"></div><script type="module" src="/pages/${name}.js"></script>`;

// The page with the sandbox may not evaluate code. Only the Worker may
// compile WebAssembly, and it has no way out either.
const PAGE_POLICY =
  "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'unsafe-inline'; img-src data:";
const WORKER_POLICY = "default-src 'none'; script-src 'wasm-unsafe-eval'";

http
  .createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const send = (type, body, policy) => {
      response.setHeader('Content-Type', `${type}; charset=utf-8`);
      if (policy) response.setHeader('Content-Security-Policy', policy);
      response.end(body);
    };
    if (pathname === '/') send('text/html', html('sandbox'), PAGE_POLICY);
    else if (pathname === '/direct') send('text/html', html('direct'));
    else if (pathname === '/worker.js') {
      const code = readFileSync(`${dist}/worker.js`);
      send('text/javascript', code, WORKER_POLICY);
    } else if (files.has(pathname)) {
      send('text/javascript', files.get(pathname));
    } else {
      response.statusCode = 404;
      response.end();
    }
  })
  .listen(Number(process.argv[2]), '127.0.0.1');
