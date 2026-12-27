import path from 'node:path';
import { build } from 'esbuild';

const ENTRY = path.resolve(
  import.meta.dirname,
  '../src/sandbox/guest/index.ts',
);
const ID = 'virtual:guest';

/** The guest runtime as one expression whose value is its exports. */
export const buildGuest = async () => {
  const { outputFiles, metafile } = await build({
    entryPoints: [ENTRY],
    bundle: true,
    write: false,
    metafile: true,
    minify: true,
    format: 'iife',
    globalName: 'guest',
    target: 'es2020',
    charset: 'utf8',
    logLevel: 'error',
  });
  return {
    code: `(()=>{${outputFiles[0].text};return guest})()`,
    files: Object.keys(metafile.inputs).map((file) => path.resolve(file)),
  };
};

/** Serves `virtual:guest` to esbuild. */
export const guestForEsbuild = {
  name: 'guest',
  setup(context) {
    context.onResolve({ filter: /^virtual:guest$/ }, () => ({
      path: ID,
      namespace: 'guest',
    }));
    context.onLoad({ filter: /.*/, namespace: 'guest' }, async () => {
      const { code, files } = await buildGuest();
      return { contents: code, loader: 'text', watchFiles: files };
    });
  },
};

/** Serves `virtual:guest` to Vite and Vitest. */
export const guestForVite = {
  name: 'guest',
  resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
  async load(id) {
    if (id !== `\0${ID}`) return undefined;
    const { code, files } = await buildGuest();
    for (const file of files) this.addWatchFile(file);
    return `export default ${JSON.stringify(code)}`;
  },
};
