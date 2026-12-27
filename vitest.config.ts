import { defineConfig } from 'vitest/config';
// @ts-expect-error A plain script without types
import { guestForVite } from './scripts/guest-plugin.mjs';

export default defineConfig({
  plugins: [guestForVite],
  test: { include: ['test/unit/**/*.test.{ts,tsx}'] },
});
