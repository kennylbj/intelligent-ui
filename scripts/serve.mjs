import { readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';

const WORKER = path.resolve(import.meta.dirname, '../dist/worker.js');

// The page with the sandbox may not evaluate code. Only the Worker may
// compile WebAssembly, and it has no way out either.
const PAGE_POLICY =
  "default-src 'none'; script-src 'self'; worker-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; img-src data:";
const WORKER_POLICY = "default-src 'none'; script-src 'wasm-unsafe-eval'";

const bundle = async (entryPoints) => {
  const { outputFiles } = await build({
    entryPoints,
    bundle: true,
    write: false,
    outdir: '/pages',
    format: 'esm',
    splitting: true,
    jsx: 'automatic',
    // tsconfig.json leads to the sources, but these pages test the build.
    tsconfigRaw: {},
    target: 'chrome105',
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'error',
  });
  return new Map(outputFiles.map((file) => [file.path, file.contents]));
};

const html = (name, style) =>
  `<!doctype html><meta charset="utf-8"><title>${name}</title><body><div id="root" style="${style}"></div><script type="module" src="/pages/${name}.js"></script>`;

/**
 * Bundles pages against dist/ and serves them. `pages` maps an address to
 * `{ entry, style, lax }`; a lax page may evaluate code. Resolves to the
 * server and its address.
 */
export const serve = async (pages, { port = 0, extra } = {}) => {
  const files = await bundle(
    Object.values(pages).map(({ entry }) => ({
      in: entry,
      out: path.parse(entry).name,
    })),
  );
  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const send = (type, body, policy) => {
      response.setHeader('Content-Type', `${type}; charset=utf-8`);
      if (policy) response.setHeader('Content-Security-Policy', policy);
      response.end(body);
    };
    const page = pages[pathname];
    if (page) {
      const name = path.parse(page.entry).name;
      const text = html(name, page.style ?? '');
      send('text/html', text, page.lax ? undefined : PAGE_POLICY);
    } else if (pathname === '/worker.js') {
      send('text/javascript', readFileSync(WORKER), WORKER_POLICY);
    } else if (files.has(pathname)) {
      send('text/javascript', files.get(pathname));
    } else {
      const body = extra?.(pathname);
      if (body === undefined) response.statusCode = 404;
      send('text/plain', body ?? '');
    }
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
};
