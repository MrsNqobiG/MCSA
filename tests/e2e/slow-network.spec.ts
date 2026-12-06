import { test, expect, type Page, type CDPSession } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

/**
 * Slow and bad networks (operator brief, 1 Oct 2026; ledger L71). MCSA's men are mostly on slow,
 * patchy prepaid connections — not on none. Until now only "fully offline" was tested
 * (crisis-path.spec.ts). Chromium only (CDP); against the production build so the service-worker
 * legs really run (skips loudly otherwise).
 *
 * Throttling: Network.emulateNetworkConditionsByRule + Network.overrideNetworkState — the installed
 * protocol (Playwright 1.63, protocol.d.ts) marks the brief's Network.emulateNetworkConditions
 * DEPRECATED in their favour; the old call is a fallback only and the report records which ran.
 * CDP packetLoss is WebRTC-only, so packet loss for page traffic is NOT emulated here (tools/netem.md).
 *
 * SERVICE WORKER: whether this throttling also slows the service worker's OWN fetches is measured by
 * the probe test below, not assumed; the answer is written to test-results/network-report.json
 * (`serviceWorkerThrottled`).
 *
 * Hard checks (fail the run): the numbers from docs/extracted/crisis-lines.json are on a cold /help;
 * "I'm not safe right now" shows them straight after the tap; and with the connection dropped
 * mid-request they stay, and no on-screen text claims help was sent. MEASURED ONLY (no pass/fail,
 * the operator sets budgets from the first report): ms to main content, bytes, and whether the Tier-1
 * ticket reached the database within the client's 12 s (evidence for finding F-009).
 */
type Profile = { latencyMs: number | null; downloadBytesPerSec: number | null; uploadBytesPerSec: number | null };
const readJson = (rel: string) => JSON.parse(fs.readFileSync(new URL(rel, import.meta.url), 'utf8'));
const PROFILES = Object.entries(readJson('../../config/network-profiles.v0.json').profiles as Record<string, Profile>);
const LINES = readJson('../../docs/extracted/crisis-lines.json') as { name: string; href: string }[]; // the numbers are never typed here
const REPORT = path.resolve('test-results', 'network-report.json');
const rows: Record<string, unknown>[] = [];
const meta: Record<string, unknown> = {
  generatedAt: new Date().toISOString(), cdpMethod: null, serviceWorkerThrottled: null, serviceWorkerProbe: null,
  caveats: [
    'If serviceWorkerThrottled is false, anything the service worker fetches itself (navigations it serves network-first, its precache) runs at full speed here — those timings are OPTIMISTIC versus a real slow link.',
    'Packet loss is not emulated (CDP packetLoss is WebRTC-only); see tools/netem.md.',
    'No pass/fail budgets: the operator sets them from this report.'
  ]
};

// phrases that would PROMISE contact or claim a request was sent — the screen must never say them (English only:
// the four other languages are listed as unchecked)
const CLAIMS = /\b(alerted|notified|on (his|its|their) way|we('ve| have) (told|sent|contacted)|someone will (call|contact|reach)|request (was )?sent|help is coming)\b/i;

test.describe.configure({ mode: 'serial' });

async function throttle(page: Page, p: { latencyMs: number; downloadBytesPerSec: number; uploadBytesPerSec: number }): Promise<CDPSession> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  const c = { latency: p.latencyMs, downloadThroughput: p.downloadBytesPerSec, uploadThroughput: p.uploadBytesPerSec };
  try {
    await cdp.send('Network.emulateNetworkConditionsByRule', { matchedNetworkConditions: [{ urlPattern: '', ...c }] });
    await cdp.send('Network.overrideNetworkState', { offline: false, ...c });
    meta.cdpMethod ??= 'Network.emulateNetworkConditionsByRule + Network.overrideNetworkState';
  } catch {
    await cdp.send('Network.emulateNetworkConditions', { offline: false, ...c });
    meta.cdpMethod = 'Network.emulateNetworkConditions (deprecated; fallback — the newer pair was rejected)';
  }
  return cdp;
}

/**
 * Two moments per page: VISIBLE (the main content is on screen — often the server-rendered HTML alone)
 * and SETTLED (load event + network quiet — the app's JavaScript has arrived, so a tap does something).
 * Bytes are counted to each moment. Requests the service worker makes itself are not seen here.
 */
async function measure(page: Page, cdp: CDPSession, url: string, visible: () => Promise<void>) {
  let bytes = 0;
  const on = (e: { encodedDataLength: number }) => { bytes += e.encodedDataLength; };
  cdp.on('Network.loadingFinished', on);
  const t0 = Date.now();
  try {
    await page.goto(url, { waitUntil: 'commit' });
    await visible();
    const msToVisible = Date.now() - t0, bytesToVisible = bytes;
    await page.waitForLoadState('load', { timeout: 120_000 });
    await page.waitForLoadState('networkidle', { timeout: 120_000 }).catch(() => {});
    return { msToVisible, bytesToVisible, msToSettled: Date.now() - t0, bytesToSettled: bytes };
  } finally { cdp.off('Network.loadingFinished', on); }
}

async function swReady(page: Page): Promise<boolean> {
  return page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try { return Boolean(await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 8000))])); } catch { return false; }
  });
}

async function signUp(page: Page, handle: string) {
  const status = await page.evaluate(async (h) => {
    const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) });
    return r.status;
  }, handle);
  expect(status).toBe(200);
}

/** F-009 evidence: did his Tier-1 ticket reach the database within `ms`? null = no database to ask */
async function ticketArrived(handle: string, ms: number): Promise<boolean | null> {
  if (!process.env.PG_URL_OPERATIONAL || !process.env.PG_URL_CLINICAL) return null;
  const op = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
  const cl = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL });
  await op.connect(); await cl.connect();
  try {
    const id = (await op.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0]?.id;
    if (!id) return false;
    const until = Date.now() + ms;
    while (Date.now() < until) {
      if ((await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1 AND source = 'help'`, [id])).rowCount) return true;
      await new Promise((r) => setTimeout(r, 500));
    }
    return false;
  } finally { await op.end(); await cl.end(); }
}

const allLinksVisible = async (page: Page, timeout: number) => {
  for (const l of LINES) await expect(page.locator(`a[href="${l.href}"]`).first(), l.name).toBeVisible({ timeout });
};

test.afterAll(() => {
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, JSON.stringify({ ...meta, results: rows }, null, 2));
});

test('probe: does the throttling also slow the service worker\'s own fetches? (recorded, not assumed)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  test.skip(!(await swReady(page)), 'NO SERVICE WORKER (dev server?) — this probe DID NOT RUN; run against npm run preview');
  await page.reload(); // now controlled by the worker
  const PROBE_LATENCY = 3000; // a deliberately large probe value, not a network profile
  await throttle(page, { latencyMs: PROBE_LATENCY, downloadBytesPerSec: -1, uploadBytesPerSec: -1 });
  // /api/health is NOT intercepted by the worker: the page's own request, so throttled
  const direct = await page.evaluate(async () => { const t = performance.now(); await fetch('/api/health', { cache: 'no-store' }); return performance.now() - t; });
  // a navigation IS intercepted: the worker fetches it network-first from its own context
  const t0 = Date.now();
  await page.goto('/?probe=' + Date.now(), { waitUntil: 'commit' });
  const viaWorker = Date.now() - t0;
  const swThrottled = viaWorker >= PROBE_LATENCY * 0.8;
  meta.serviceWorkerThrottled = swThrottled;
  meta.serviceWorkerProbe = { probeLatencyMs: PROBE_LATENCY, directRequestMs: Math.round(direct), workerServedNavigationMs: viaWorker };
  expect(direct, 'the probe itself must slow the page\'s own request').toBeGreaterThanOrEqual(PROBE_LATENCY * 0.8);
});

for (const [name, p] of PROFILES) {
  const runnable = p.latencyMs !== null && p.downloadBytesPerSec !== null && p.uploadBytesPerSec !== null;
  const prof = runnable ? { latencyMs: p.latencyMs!, downloadBytesPerSec: p.downloadBytesPerSec!, uploadBytesPerSec: p.uploadBytesPerSec! } : null;
  const skipMsg = `${name} profile NOT RUN — needs sourced values`;

  test.describe(`profile: ${name}`, () => {
    test(`[${name}] cold /help: every crisis line is there as its link`, async ({ page }) => {
      test.skip(!prof, skipMsg);
      test.setTimeout(120_000);
      const cdp = await throttle(page, prof!);
      rows.push({ profile: name, page: '/help (cold)', ...(await measure(page, cdp, '/help', () => allLinksVisible(page, 60_000))) });
    });

    test(`[${name}] measured: landing and signed-in home`, async ({ page }) => {
      test.skip(!prof, skipMsg);
      test.setTimeout(180_000);
      const cdp = await throttle(page, prof!);
      rows.push({ profile: name, page: '/ (first visit)', ...(await measure(page, cdp, '/', () => expect(page.locator('[data-screen-label="A0 Landing"]')).toBeVisible({ timeout: 90_000 }))) });
      await signUp(page, 'nw_' + Math.random().toString(36).slice(2, 10));
      rows.push({ profile: name, page: '/?screen=home (signed in; shell may now come from the service worker)', ...(await measure(page, cdp, '/?screen=home', () => expect(page.locator('[data-screen-label="A4 Home feed"]')).toBeVisible({ timeout: 90_000 }))) });
    });

    test(`[${name}] "I'm not safe right now": the numbers straight after the tap (and did the ticket arrive?)`, async ({ page }) => {
      test.skip(!prof, skipMsg);
      test.setTimeout(120_000);
      await throttle(page, prof!);
      await page.goto('/');
      const handle = 'nw_' + Math.random().toString(36).slice(2, 10);
      await signUp(page, handle);
      await page.goto('/?screen=crisis');
      const button = page.locator('[data-action="crisisNotSafe"]');
      await expect(button).toBeVisible({ timeout: 60_000 });
      await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { __mcsaLive?: boolean }).__mcsaLive)), { timeout: 60_000 }).toBe(true); // L917b: the app is live, so the tap tests ITS handler, not app.html's early fallback
      await button.click();
      const tapped = Date.now();
      await expect(page.locator(`a[href="${LINES.find((l) => l.href.startsWith('tel:'))!.href}"]`).first()).toBeVisible({ timeout: 3000 });
      const msToNumbers = Date.now() - tapped;
      rows.push({ profile: name, page: 'A7 not-safe → numbers', msToVisible: msToNumbers, ticketArrivedWithin12s: await ticketArrived(handle, 12_000) });
    });

    test(`[${name}] connection drops mid-request: numbers stay, nothing claims help was sent`, async ({ page, context }) => {
      test.skip(!prof, skipMsg);
      test.setTimeout(120_000);
      await throttle(page, prof!);
      await page.goto('/');
      await signUp(page, 'nw_' + Math.random().toString(36).slice(2, 10));
      await page.goto('/?screen=crisis');
      const button = page.locator('[data-action="crisisNotSafe"]');
      await expect(button).toBeVisible({ timeout: 60_000 });
      await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { __mcsaLive?: boolean }).__mcsaLive)), { timeout: 60_000 }).toBe(true); // L917b: the app is live, so the tap tests ITS handler, not app.html's early fallback
      await button.click();
      await context.setOffline(true); // the request is in flight on a slow link — now the link is gone
      try {
        await page.waitForTimeout(2000);
        const tels = LINES.filter((l) => l.href.startsWith('tel:'));
        for (const l of tels) await expect(page.locator(`a[href="${l.href}"]`).first(), l.name).toBeVisible();
        const text = await page.locator('body').innerText();
        expect(text.match(CLAIMS)?.[0] ?? null, 'on-screen text must never claim help was sent').toBeNull();
      } finally {
        await context.setOffline(false);
      }
    });
  });
}
