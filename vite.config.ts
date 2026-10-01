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
    // L74b: these are correctness tests against a real database, and several sign accounts up (argon2id is
    // deliberately slow). Vitest's 5 s default tripped once on this laptop (a notifications test at 5,032 ms,
    // passing in well under a second when re-run) — a timeout is not a finding about the code. 20 s keeps a
    // genuinely hung test failing while ending false alarms on slow hardware.
    testTimeout: 20_000,
    passWithNoTests: false
  }
});
