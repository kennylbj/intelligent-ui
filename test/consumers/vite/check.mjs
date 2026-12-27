import { globSync, readFileSync } from 'node:fs';

const output = globSync('dist/assets/*.js')
  .map((file) => readFileSync(file, 'utf8'))
  .join('');
if (!output.includes('consumer-ok')) throw new Error('nothing was built');
