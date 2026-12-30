import { defineConfig, devices } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';

/**
 * L185 — the offline features, proved OVER THE DEMO LINK (operator, 9 Nov: "prove by test, over the link with the phone's
 * network cut"). LINK_URL is the address demo-link.mjs printed (a trycloudflare.com address); the gate's password is read
 * from the git-ignored log beside the tool and never printed. A phone-sized Chromium stands in for the phone: "network cut"
 * is the browser's own offline switch plus every request aborted (tests/e2e/offline.ts), not a real phone's airplane mode.
 * Run: LINK_URL=https://<name>.trycloudflare.com npx playwright test -c playwright.link.config.ts
 * Dry run of the spec itself against the local test server: LINK_DRYRUN=1 LINK_URL=https://localhost:4173 (no gate).
 */
const PASS_FILE = 'scripts/dev/demo-link-password.log';
const dry = process.env.LINK_DRYRUN === '1';
const main = dry ? (await import('./playwright.config')).default : undefined; // it refuses a database that is not a test one; the check over the link touches none
const password = !dry && existsSync(PASS_FILE) ? readFileSync(PASS_FILE, 'utf8').trim() : '';

export default defineConfig({
  testDir: 'tests/demo',
  testMatch: ['offline-link.spec.ts', 'security-link.spec.ts'],
  timeout: 180_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  expect: { timeout: 20_000 }, // a quick tunnel is slower than localhost
  use: {
    ...devices['Pixel 7'],
    baseURL: process.env.LINK_URL,
    navigationTimeout: 60_000,
    ignoreHTTPSErrors: dry, // the local dry run uses the dev certificate; the real link has a real one
    // a service worker refuses an untrusted certificate even with ignoreHTTPSErrors (the main config does the same)
    ...(dry ? { launchOptions: { args: ['--ignore-certificate-errors'] } } : {}),
    ...(password ? { httpCredentials: { username: 'demo', password } } : {})
  },
  // the dry run owns the same fresh test server as the main suite; the real run talks only to the link
  ...(dry ? { webServer: main?.webServer } : {})
});
