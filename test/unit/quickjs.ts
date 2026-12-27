import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const file = createRequire(import.meta.url).resolve(
  '@jitl/quickjs-wasmfile-release-sync/wasm',
);

/** What the build embeds in the Worker. */
export const wasmBinary = new Uint8Array(readFileSync(file)).buffer;
