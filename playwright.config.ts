import { defineConfig, devices } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ensureDevCert, CERT_DIR } from './tools/dev-cert.mjs';
import { BASE } from './tests/e2e/base';
import { loadEnv } from 'vite';
import { refuseRealDatabase } from './tests/tier1/test-database-only'; // the browser tests end lockdowns and empty tables: never on a real or demo database
import './tests/e2e/axe-in-page'; // L761: accessibility checks run in the page, not a second tab
import './tests/e2e/never-quiet'; // L781: a page that never goes quiet says what it still has open
import { generateVAPIDKeys } from 'web-push';

// the server these tests start reads .env too, so the database named there has to be a test one as well
refuseRealDatabase(loadEnv('production', process.cwd(), ''));

const vapid = generateVAPIDKeys(); // SG4: a throwaway pair for each run; the fake sender never uses it

// L77: every test runs over HTTPS (tools/dev-cert.mjs) — WebKit drops the Secure session cookie on plain
// http://localhost, and production is HTTPS-only anyway. The certificate is self-signed and test-only.
ensureDevCert();

// L801: one id per test run, set where the run starts; workers (and a worker restarted after a failure) inherit it.
// Reports written row by row (tests/e2e/latency-record.ts) use it to tell this run's file from an old one.
process.env.E2E_RUN_ID ??= `${Date.now()}-${process.pid}`;

// L739: what the server saw and what Firefox logged, read by load-failure-reporter.ts only when a page load fails. In a new
// folder outside the repository; set once here, inherited by the workers. Firefox writes its own network codes, no headers.
if (process.env.CI && !process.env.E2E_REQUEST_LINES) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-e2e-'));
  fs.mkdirSync(path.join(dir, 'firefox'));
  process.env.E2E_REQUEST_LINES = path.join(dir, 'requests.log');
  process.env.E2E_FIREFOX_LOGS = path.join(dir, 'firefox');
}

/**
 * L77 (operator, 1 Oct: "all tests to pass... including chromium etc"): five browser projects.
 * Each project runs on its OWN server and database — in CI a separate matrix job each, locally one
 * after another with a re-seed — because the server's limiters (sign-ups per IP, failed MFA codes) are
 * real and are never loosened for tests. Run one project per invocation: `--project=<name>`.
 *
 * Specs a project does NOT run, and why (never a skip — scripts/audit/e2e-skips.mjs fails on skips):
 *  - BROWSERLESS: these specs use only the `request` fixture; repeating them per engine proves nothing,
 *    so they run once, in `chromium`.
 *  - CHROMIUM_ONLY: CDP network throttling exists only in Chromium. Every engine runs
 *    slow-response.spec.ts instead (route delays and a hung server).
 */
const BROWSERLESS = ['**/adversarial-api.spec.ts', '**/health.spec.ts', '**/no-limit-on-help.spec.ts'];
const CHROMIUM_ONLY = ['**/slow-network.spec.ts', '**/interaction-latency.spec.ts', '**/interaction-latency-busy.spec.ts', '**/staff-alert-worker.spec.ts', '**/stalled-worker.spec.ts', '**/early-press-worker.spec.ts']; // CDP throttling (network, CPU); a push event delivered to the worker (SG4); the worker's store and network stopped from inside it (F65, F339)
const notChromium = [...BROWSERLESS, ...CHROMIUM_ONLY];
// L309: a test that watches the requests of a page the service worker controls cannot run on WebKit, where Playwright
// sees none of them (the L77 note below). Never a skip: listed here, with the reason, and run on the other engines.
const WORKER_REQUESTS_SEEN = ['**/offline-session-hint.spec.ts', '**/early-press-late.spec.ts'];

// L77: the TEST browsers accept the throwaway certificate fully, so the service worker registers over HTTPS
// as it does in production (a certificate error blocks service-worker registration in Chromium and Firefox
// even with ignoreHTTPSErrors; measured with a probe, 1 Oct). Test-browser settings only — the app, its
// cookies and its headers are unchanged. WebKit needs neither.
const chromiumTls = { launchOptions: { args: ['--ignore-certificate-errors'] } };
const firefoxLog = process.env.E2E_FIREFOX_LOGS
  ? { env: { ...(process.env as Record<string, string>), MOZ_LOG: 'timestamp,DocumentChannel:4,DocLoader:4', MOZ_LOG_FILE: path.join(process.env.E2E_FIREFOX_LOGS, 'moz-%PID') } }
  : {};
const firefoxTls = { launchOptions: { firefoxUserPrefs: { 'dom.serviceWorkers.testing.enabled': true }, ...firefoxLog } };

// L77: on WebKit, Playwright cannot see or route the requests of a page a service worker controls (probed:
// 0 of 1 requests seen), and whether the worker has taken control yet depends on timing — so any WebKit test
// that waits on a response became intermittent (the rally test failed on 2 of 4 runs). The worker is OFF by
// default on the two WebKit projects and ON for exactly the tests ABOUT the worker (crisis-path's offline
// card, privacy-checkin's card-survives-log-out), which opt back in with test.use({ serviceWorkers: 'allow' }).
const webkitNoWorker = { serviceWorkers: 'block' as const };

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000, // L50: a staff sign-in may wait up to 31 s for the next TOTP step (the server refuses a replayed code)
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'test-results/e2e-report.json' }], ['./tests/e2e/load-failure-reporter.ts']],
  use: {
    baseURL: BASE,
    ignoreHTTPSErrors: true // the throwaway self-signed test certificate (tools/dev-cert.mjs)
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...chromiumTls } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], ...firefoxTls }, testIgnore: notChromium },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...webkitNoWorker }, testIgnore: [...notChromium, ...WORKER_REQUESTS_SEEN] },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'], ...chromiumTls }, testIgnore: notChromium },
    { name: 'mobile-safari', use: { ...devices['iPhone 15'], ...webkitNoWorker }, testIgnore: [...notChromium, ...WORKER_REQUESTS_SEEN] }
  ],
  webServer: {
    // CI runs against the production build (so the service-worker/offline leg really
    // runs); locally the dev server is lighter on a memory-starved machine.
    command: process.env.CI
      ? 'npm run preview -- --port 4173 --strictPort'
      : 'npm run dev -- --port 4173 --strictPort',
    url: BASE,
    ignoreHTTPSErrors: true,
    // vite.config.ts serves HTTPS only when E2E_TLS_DIR is set. L95: the limits are shared across processes now, so
    // the whole suite's sign-ups from one address count together; the test server scales the auth/write limits
    // (production refuses this setting — src/lib/server/env.ts). The help path has no limit to scale.
    env: { E2E_TLS_DIR: CERT_DIR, RATE_LIMIT_MULTIPLIER: '20', ALERT_SENDER: 'fake', VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey, VAPID_SUBJECT: 'https://example.org' }, // L101: alerts go through the fake sender (real senders are a §12.3 stop)
    // L77: never attach to a server that is already running — a test run must own a fresh server for its fresh
    // database (the limiters are in-memory). A still-closing server from the previous project once contaminated a
    // whole run (429s, a missing room); now a busy port fails the run loudly instead.
    reuseExistingServer: false,
    timeout: 120_000
  }
});
