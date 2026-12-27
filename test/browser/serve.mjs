// Serves the test pages.
//
//   node test/browser/serve.mjs <port>
import { serve } from '../../scripts/serve.mjs';

const here = `${import.meta.dirname}/page`;
const style = 'width:760px';

await serve(
  {
    '/': { entry: `${here}/sandbox.tsx`, style },
    '/direct': { entry: `${here}/direct.tsx`, style, lax: true },
  },
  { port: Number(process.argv[2]) },
);
