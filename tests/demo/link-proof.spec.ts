import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import fs from 'node:fs';

/**
 * Over the demo LINK (operator, 9 Nov). Each test names one claim; only what passes goes into DEMO_SCRIPT.md.
 * "Network cut" = the browser context set offline AND every request aborted (tests/e2e/offline.ts, L130), in Android
 * Chrome emulation. It is NOT a real phone in airplane mode: that is the operator's rehearsal.
 * Writes: for ManA_demo, help requests and sign-ins; for ManB_demo, one check-in and a sign-in (sessions and their audit rows) (sessions and their audit rows). Run it on the
 * demo database AFTER its reset, then reset again before the show (docs/runbooks/demo-usb-rehearsal.md).
 */
const MAIN = 'C:/Users/nqobi/Projects/MCSA-v2';
const LINK = process.env.LINK_URL!;
const creds = (): Record<string, string> => Object.fromEntries(
  fs.readFileSync(`${MAIN}/scripts/dev/mcsa_demo_cloud-seed.log`, 'utf8').split(/\r?\n/)
    .map((l) => l.match(/^(\S+) \([a-z]+\): passphrase (\S+)$/)).filter(Boolean).map((m) => [m![1], m![2]])
);
const HELP_FILE = fs.readFileSync(`${MAIN}/static/help-card.html`); // the folder the link serves
const MAN = 'ManA_demo';

async function cut(context: BrowserContext) {
  await context.setOffline(true);
  await context.route('**/*', (r) => r.abort('internetdisconnected'));
}
async function restore(context: BrowserContext) {
  await context.unroute('**/*');
  await context.setOffline(false);
}
async function signIn(page: Page, who = MAN) {
  await page.goto('/signin');
  await page.fill('input[name="handle"]', who);
  await page.fill('input[name="passphrase"]', creds()[who]);
  await Promise.all([page.waitForEvent('load', { timeout: 30_000 }), page.locator('form button').first().click()]);
  expect((await (await page.request.get('/api/me')).json()).signedIn).toBe(true);
}
async function workerReady(page: Page) {
  await page.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('no service worker')), 20_000))]));
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 20_000 }).toBe(true);
}
async function openKnown(page: Page, query: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/' + query)]);
  await page.waitForTimeout(400);
}

test.describe.configure({ mode: 'serial' });

// Plain fetch, never Playwright's request context: that one silently inherits the config's httpCredentials (found 10 Nov:
// it got 200 on "/" where curl, with no password, got 401).
const bare = (path: string, init?: RequestInit) => fetch(new URL(path, LINK), { redirect: 'manual', ...init });

test('SECURITY 5a: without the password the link refuses every page but /help', async () => {
  for (const p of ['/', '/?screen=home', '/signin', '/expert', '/api/health', '/api/me']) {
    const r = await bare(p);
    expect(r.status, p).toBe(401);
    expect(r.headers.get('www-authenticate') ?? '', `${p}: a browser is asked for the password`).toMatch(/^Basic /);
    expect(await r.text(), p).toContain('href="/help"');
  }
  const post = await bare('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }) });
  expect(post.status, 'nothing can be sent without the password').toBe(401);
});

test('SECURITY 5b: /help is open without the password, and is the card byte for byte', async () => {
  const r = await bare('/help');
  expect(r.status).toBe(200);
  const body = Buffer.from(await r.arrayBuffer());
  expect(Buffer.compare(body, HELP_FILE), 'the same bytes as static/help-card.html').toBe(0);
  expect(body.toString('utf8')).not.toMatch(/<script/i);
});

test('OFFLINE 1+2: after one visit (and one reload), with the network cut, a new tab opens the app and HELP gives the numbers', async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await signIn(page);
    await openKnown(page, '?screen=home');
    await workerReady(page); // the setup step: open the app, then reload once, with signal
    await cut(context);
    const proof = await page.evaluate(async () => { try { return (await fetch('/api/health?offline-proof=' + Date.now(), { cache: 'no-store' })).status; } catch { return null; } });
    expect(proof, 'really offline: an uncached request fails').toBeNull();
    await page.close();
    const cold = await context.newPage(); // a new tab, the old one closed (not a browser restart: the worker is still installed)
    await cold.goto('/');
    await expect(cold.locator('main.phone')).toBeVisible({ timeout: 15_000 });
    await cold.locator('[data-action="goHelp"]').first().click(); // tap HELP, as on stage
    await expect(cold.locator('a[href^="tel:"]').first()).toBeVisible();
    const help = await context.newPage();
    await help.goto('/help');
    await expect(help).toHaveTitle('Talk to someone now');
    await expect(help.locator('a[href^="tel:"]').first()).toBeVisible();
  } finally { await restore(context).catch(() => {}); await context.close(); }
});

/** POSTs to a path that carry queuedBy: only the phone's kept copy (offline-queue.js flush) sends that field. */
function keptSends(context: BrowserContext, path: string) {
  const seen: number[] = [];
  context.on('response', async (r) => {
    if (new URL(r.url()).pathname !== path || r.request().method() !== 'POST') return;
    const body = r.request().postDataJSON() ?? {};
    if ('queuedBy' in body) seen.push(r.status());
  });
  return seen;
}

test('OFFLINE 3: signed in, network cut after the app opened: "I am not safe" is kept ON THE PHONE and that copy is sent when the signal returns', async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await signIn(page);
    const consents = (await (await page.request.get('/api/consent')).json()).consents;
    expect(consents, 'the consent answer has its usual shape').toBeTruthy();
    test.skip(!consents.crisis_features, `${MAN} has Crisis features off on the demo database: this test DID NOT RUN`);
    await openKnown(page, '?screen=crisis');
    await workerReady(page); // the setup step (reload once, with signal)
    await openKnown(page, '?screen=crisis'); // and let the page's own session check answer before the signal goes
    await cut(context);
    await page.locator('[data-action="crisisNotSafe"]').click();
    await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
    await expect(page.locator('[data-host="ticket-status"]')).toContainText('Saved on this phone, not sent yet');
    await page.close(); // the app's own retries die with the page: only the copy kept on the phone is left
    const sent = keptSends(context, '/api/crisis/tickets');
    await restore(context);
    const next = await context.newPage();
    await openKnown(next, '?screen=home'); // next open with signal
    await expect.poll(() => sent, { timeout: 30_000, message: 'the kept copy (with queuedBy) reached the server' }).toContain(200);
  } finally { await restore(context).catch(() => {}); await context.close(); }
});

test('OFFLINE 3b: no signal at all when the app opens: the numbers show, the screen does not claim it was kept, nothing is sent', async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await signIn(page);
    await openKnown(page, '?screen=home');
    await workerReady(page);
    await cut(context);
    await page.close();
    const cold = await context.newPage();
    await cold.goto('/?screen=crisis');
    await expect(cold.locator('main.phone')).toBeVisible({ timeout: 15_000 });
    await cold.locator('[data-action="crisisNotSafe"]').click();
    await expect(cold.locator('a[href^="tel:"]').first()).toBeVisible();
    await cold.waitForTimeout(2000);
    await expect(cold.locator('[data-host="ticket-status"]')).toHaveCount(0); // no "Saved on this phone" claimed
    // the context is closed while still offline: nothing from this test can reach the server afterwards
  } finally { await context.close(); }
});

test('OFFLINE 4 + SECURITY 1: signed in, network cut after the app opened: a check-in is kept on the phone and that copy is sent later', async ({ browser }) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await signIn(page, 'ManB_demo'); // ManA_demo checked in during the first run; ManB_demo had not
    expect((await (await page.request.get('/api/me')).json()).checkedInToday, 'not checked in yet today: run after the reset').toBe(false);
    await openKnown(page, '?screen=home&overlay=checkin');
    await cut(context);
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); await page.locator('[data-action="checkIn"]').click(); // an ordinary face ("okay"), not the heaviest
    await expect(page.locator('body')).toContainText('Saved on this phone, not sent yet');
    await page.close();
    const sent = keptSends(context, '/api/checkin');
    await restore(context);
    const next = await context.newPage();
    await openKnown(next, '?screen=home');
    await expect.poll(() => sent, { timeout: 30_000, message: 'the kept copy reached the server' }).toContain(200);
    await expect.poll(async () => (await (await next.request.get('/api/me')).json()).checkedInToday, { timeout: 15_000 }).toBe(true);
    console.log(`OFFLINE 4: kept check-in ("okay") delivered at ${new Date().toISOString()}`);
  } finally { await restore(context).catch(() => {}); await context.close(); }
});
