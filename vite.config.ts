import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit()],
  build: {
    // this machine runs near its RAM ceiling; gzip-size reporting is what the
    // bundle-budget audit does anyway (scripts/audit/bundle-budget.mjs)
    reportCompressedSize: false
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/tier1/**/*.test.ts'],
    passWithNoTests: false
  }
});
