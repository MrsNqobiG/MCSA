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
    // Tier-1 suites share one real database, and two of them (LF1, AD1) revoke the audit role's
    // INSERT for a moment — run files one at a time so no other suite's audit write lands in that window
    fileParallelism: false,
    passWithNoTests: false
  }
});
