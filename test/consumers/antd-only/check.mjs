// Some hosts use the components as ordinary code, where Workers and
// WebAssembly are forbidden. Nothing of the sandbox may get in.
import { build } from 'esbuild';

const { metafile } = await build({
  entryPoints: ['main.tsx'],
  bundle: true,
  write: false,
  metafile: true,
  jsx: 'automatic',
  packages: 'bundle',
  external: ['react', 'react-dom', 'antd', 'echarts'],
});
const files = Object.keys(metafile.inputs);
const ours = files.filter((file) => file.includes('intelligent-ui/dist'));
const sandbox = ours.filter((file) => /worker|\/react\//.test(file));
if (ours.length === 0) throw new Error('the package is not in the bundle');
if (sandbox.length > 0) throw new Error(`the sandbox got in: ${sandbox}`);
