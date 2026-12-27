// Opens the playground: pnpm playground
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from '../scripts/serve.mjs';

const replies = path.resolve(import.meta.dirname, '../fixtures/replies');
const names = readdirSync(replies);

const { url } = await serve(
  { '/': { entry: `${import.meta.dirname}/main.tsx` } },
  {
    port: Number(process.env.PORT ?? 4880),
    extra: (address) => {
      if (address === '/replies') return names.join('\n');
      const name = path.basename(address);
      return names.includes(name)
        ? readFileSync(path.join(replies, name), 'utf8')
        : undefined;
    },
  },
);
console.log(url);
