import { defineConfig } from 'vitest/config';
import { guestForVite } from './scripts/guest-plugin.mjs';

/** Like the `text` loader of the build. */
const markdown = {
  name: 'markdown',
  enforce: 'pre' as const,
  transform: (code: string, id: string) =>
    id.endsWith('.md') ? `export default ${JSON.stringify(code)}` : undefined,
};

export default defineConfig({
  plugins: [guestForVite, markdown],
  test: { include: ['test/unit/**/*.test.{ts,tsx}'] },
});
