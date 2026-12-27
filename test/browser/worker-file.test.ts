import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// The bundler of a project minifies the Worker once more, and one of them broke
// a string that held QuickJS as binary data: \x00 before a digit became \00,
// which a template literal doesn't allow.
test('the Worker file holds no binary data as text', () => {
  const worker = readFileSync('dist/worker.js', 'utf8');
  // biome-ignore lint/suspicious/noControlCharactersInRegex: they are the point
  expect(worker.match(/[\x00-\x08\x0e-\x1f]/g) ?? []).toHaveLength(0);
  expect(worker.match(/(\\x[0-9a-f]{2}|\\0){4,}/gi) ?? []).toHaveLength(0);
});
