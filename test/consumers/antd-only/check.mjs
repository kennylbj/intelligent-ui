// Some hosts use the components as ordinary code, where Workers and
// WebAssembly are forbidden. Nothing of the sandbox may get in, and nobody
// wants to load a table for the sake of a number.
import { build } from 'esbuild';

/** The code, and the names of the antd components in it. */
const bundle = async (code) => {
  const { outputFiles, metafile } = await build({
    stdin: { contents: code, resolveDir: import.meta.dirname, loader: 'tsx' },
    bundle: true,
    write: false,
    minify: true,
    metafile: true,
    format: 'esm',
    jsx: 'automatic',
    external: ['react', 'react-dom', 'echarts'],
  });
  const [{ inputs }] = Object.values(metafile.outputs);
  const used = Object.keys(inputs)
    .filter((file) => inputs[file].bytesInOutput > 0)
    .map((file) => /antd\/es\/([\w-]+)\//.exec(file)?.[1]);
  return { text: outputFiles[0].text, antd: new Set(used) };
};

const [all, one] = await Promise.all([
  bundle(`export * from './main.tsx'`),
  bundle(`export { Stat } from '@kennylbj/intelligent-ui/antd'`),
]);

if (!all.antd.has('table')) throw new Error('the components are missing');
// The attribute of `<IntelligentUI>`. The stylesheet has it too, without quotes.
const MARK = '"data-intelligent-ui"';
for (const sign of ['new Worker', 'WebAssembly', MARK]) {
  if (all.text.includes(sign)) throw new Error(`the sandbox got in: ${sign}`);
}

if (!one.text.includes('iui-stat')) throw new Error('Stat is missing');
for (const other of ['table', 'select', 'tabs', 'input-number']) {
  if (one.antd.has(other)) throw new Error(`Stat brings along ${other}`);
}
