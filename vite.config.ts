import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import fs from 'node:fs';

// L77: the browser tests run over HTTPS (WebKit drops Secure cookies on http://localhost). Set only by
// playwright.config.ts for the test server; the deployed app terminates TLS at the host, not here.
const tlsDir = process.env.E2E_TLS_DIR;
const https = tlsDir
  ? { key: fs.readFileSync(`${tlsDir}/localhost.key`), cert: fs.readFileSync(`${tlsDir}/localhost.crt`) }
  : undefined;

export default defineConfig({
  plugins: [sveltekit()],
  server: { https },
  preview: { https },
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
    passWithNoTests: false,
    // L399 (gate): never against a real database
    setupFiles: ['tests/shared/db-guard.ts']
  }
});
