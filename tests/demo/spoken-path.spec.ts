import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import { generate } from 'otplib';
import { NUMBERS } from '../e2e/lines';
import { FALSE_LINES } from '../e2e/false-lines';
import { cleanEnv, parseEnv, seedLogPath } from '../../tools/demo-db.mjs';
import { A_POST, MEN, ensureMen, waitForServer } from '../../tools/demo-start.mjs';

/**
 * L145 — the demo as it is spoken, on the setup it runs on: the real `node build/index.js`, plain http://localhost:3000,
 * a phone-sized Chromium, every man and staff member from the real seed. The demo-readiness check found the main suite
 * proves none of this setup (it runs vite preview over HTTPS). Where the script says the server is off, this stops the
 * real process. Own database only (scripts/dev/demo-rehearse.sh); it can never reach mcsa_demo.
 * What it cannot prove: the USB link, a real phone, and how the presenter's timing feels.
 */
const NOT_SURE = (JSON.parse(fs.readFileSync('config/copy-overrides.v0.json', 'utf8')) as { additions: { ticketQueuedNotSure: { value: string } } }).additions.ticketQueuedNotSure.value; // on USB the phone keeps its own connection
const ENV = '.env.demo-dryrun';
const DB = 'mcsa_demo_dryrun_test';
const vars = parseEnv(fs.readFileSync(ENV, 'utf8'));
if (!vars.PG_URL_OWNER.endsWith(`/${DB}`)) throw new Error('REFUSED: the rehearsal runs only on its own database');
const ORIGIN = vars.ORIGIN;
const FALSE = FALSE_LINES as RegExp[];

let server: ChildProcess | null = null;
async function startServer() {
  server = spawn(process.execPath, [`--env-file=${ENV}`, 'build/index.js'], { env: cleanEnv(vars), stdio: 'ignore' });
  await waitForServer(ORIGIN);
}
async function stopServer() {
  const s = server;
  if (!s) return;
  const gone = new Promise((r) => s.once('exit', r));
  s.kill();
  await gone;
  server = null;
  // prove it: "no server" is what is said aloud
  await expect(fetch(`${ORIGIN}/api/health`, { signal: AbortSignal.timeout(2000) })).rejects.toThrow();
}

const creds = () => {
  const out: Record<string, string> = {};
  for (const m of fs.readFileSync(seedLogPath(DB), 'utf8').matchAll(/^(\S+) \(\w+\): passphrase (\S+)$/gm)) out[m[1]] = m[2];
  return out;
};
async function noFalseLine(page: Page) {
  const text = await page.locator('body').innerText();
  for (const re of FALSE) expect(text, `false line on screen: ${re}`).not.toMatch(re);
}
async function submit(page: Page, button: ReturnType<Page['locator']>) {
  const loaded = page.waitForEvent('load', { timeout: 30_000 });
  await button.click();
  await loaded;
}
async function signIn(page: Page, handle: string) {
  await page.goto('/signin');
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="passphrase"]', creds()[handle]);
  await submit(page, page.locator('form button').first());
  if (new URL(page.url()).pathname === '/mfa') {
    await page.fill('input[name="code"]', await generate({ secret: vars.SEED_MFA_SECRET }));
    await submit(page, page.locator('form button').first());
  }
  const where = `${page.url()} :: ${(await page.locator('body').innerText()).slice(0, 200).replace(/\n/g, ' | ')}`;
  expect((await (await page.request.get('/api/me')).json()).signedIn, `${handle} signed in over plain http; stopped at ${where}`).toBe(true);
}
async function workerReady(page: Page) {
  await page.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('no service worker over plain http')), 20_000))]));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 20_000 }).catch(() => {});
}
async function openOnScreen(page: Page, query: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/' + query)]);
  await page.waitForTimeout(400);
}

test.describe.configure({ mode: 'serial' });

let browserRef: Browser;
let manA: BrowserContext, expertCtx: BrowserContext, modCtx: BrowserContext, manB: BrowserContext, joiner: BrowserContext;
let a: Page, ex: Page, mod: Page, b: Page, j: Page;

test.beforeAll(async ({ browser }) => {
  browserRef = browser;
  await startServer();
  expect(await ensureMen(ORIGIN, seedLogPath(DB))).toEqual([MEN.A, MEN.B]);
  const made = async () => { const c = await browserRef.newContext(); return [c, await c.newPage()] as const; };
  [manA, a] = await made();
  [expertCtx, ex] = await made();
  [modCtx, mod] = await made();
  [manB, b] = await made();
  [joiner, j] = await made();
});
test.afterAll(async () => { await stopServer().catch(() => {}); });

test('set-up: the runbook prepares man A and the staff, all over plain http', async () => {
  await signIn(a, MEN.A);
  await openOnScreen(a, '');
  await openOnScreen(a, ''); // the runbook's "open it twice with signal"
  await workerReady(a);
  await signIn(ex, 'Dr_Mokoena_demo');
  await ex.goto('/expert');
  await expect(ex.locator('form.oncall')).toContainText('On call'); // already on call: the runbook must not say switch it
  await signIn(mod, 'Mod_demo');
  await signIn(b, MEN.B);
});

test('section 1: the numbers in one tap; /help survives the real server stopping', async () => {
  await j.goto('/');
  await j.locator('[data-screen-label^="A0"] [data-action="goHelp"]').click();
  await expect(j.locator(NUMBERS).first()).toBeVisible();
  const help = await j.request.get('/help');
  const html = await help.text();
  expect(Buffer.byteLength(html), 'the size said aloud: 5.6 KB').toBeLessThanOrEqual(5_900);
  expect(html).not.toMatch(/<script/i);
  await j.goto('/help');
  await workerReady(j);
  await stopServer();
  await j.reload();
  await expect(j.locator(NUMBERS).first()).toBeVisible();
  await startServer();
});

test('section 1b: "I\'m not safe" from the bookmark: numbers first, Sent, the expert claims after Check for new tickets', async () => {
  await ex.goto('/expert'); // the expert window is already open before the tap, as it will be on stage
  await openOnScreen(a, '?screen=crisis');
  await a.locator('[data-action="crisisNotSafe"]').click();
  await expect(a.locator(NUMBERS).first()).toBeVisible();
  await expect(a.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team', { timeout: 20_000 });
  await noFalseLine(a);
  await expect(ex.locator('li.ticket.tier1')).toHaveCount(0); // the screen does not update by itself: the script says tap the button
  await ex.getByRole('button', { name: 'Check for new tickets' }).click();
  const t = ex.locator('li.ticket.tier1').first();
  await expect(t).toBeVisible();
  await submit(ex, t.getByRole('button', { name: /^Claim/ }));
  await expect(ex.locator('li.ticket.mine').first()).toBeVisible();
  await submit(ex, ex.locator('li.ticket.mine').first().getByRole('button', { name: /First contact made/ }));
  await expect(ex.getByRole('status').first()).toContainText('first contact');
});

test('section 1b step 3: the server stops while he is in the app: saved on this phone, then Sent once it returns', async () => {
  await openOnScreen(a, '?screen=crisis');
  await stopServer();
  await a.locator('[data-action="crisisNotSafe"]').click();
  await expect(a.locator(NUMBERS).first()).toBeVisible();
  await expect(a.locator('[data-host="ticket-status"]')).toContainText(NOT_SURE, { timeout: 30_000 });
  await startServer();
  // with the server (not the phone's signal) coming back no online event fires: this measures the bounded retries
  await expect(a.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team', { timeout: 150_000 });
});

test('section 1c: a cold open with the real server stopped: the app opens and the numbers are one tap away', async () => {
  await stopServer();
  const cold = await manA.newPage();
  await cold.goto('/?screen=home');
  await expect(cold.locator('[data-screen-label]').first()).toBeVisible();
  await cold.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await expect(cold.locator(NUMBERS).first()).toBeVisible();
  await noFalseLine(cold);
  await cold.close();
  await startServer();
});

test('section 2: joining through the screens over plain http; help mid-way keeps the codes', async () => {
  const tag = Math.random().toString(36).slice(2, 8);
  await j.goto('/');
  await j.locator('[data-action="goRole"]').click();
  await j.locator('[data-action="goPopiaMember"]').click();
  await j.locator('[data-action="on28.skip"]').click(); // F22: the short story comes before the notice
  for (const c of await j.locator('[data-action="pc.toggle"]').all()) await c.click();
  await j.locator('[data-action="popiaContinue"]').click();
  await expect(j.locator('.phone')).toHaveAttribute('data-screen', 'consent');
  await j.locator('[data-action="goAvatar"]').click();
  await j.fill('input[name="handle"]', 'demo_join_' + tag);
  await j.fill('input[name="passphrase"]', 'correct horse battery');
  await j.locator('[data-host-screen="join"] button.primary').click();
  const codes = j.locator('[data-host-screen="codes"] .codes li');
  await expect(codes).toHaveCount(5);
  const first = await codes.first().innerText();
  await j.locator('.help-badge').click();
  await expect(j.locator(NUMBERS).first()).toBeVisible();
  await j.locator('[data-action="back"]').first().click();
  await expect(j.locator('[data-host-screen="codes"] .codes li').first()).toHaveText(first);
  await j.locator('[data-host-screen="codes"] input[type="checkbox"]').check();
  await j.locator('[data-host-screen="codes"] button.primary').click();
  await j.locator('[data-action="goHome"]:visible').first().click();
  await j.locator('[data-action="n99.skip"]').click(); // F22: the walk-out, once
  await expect(j.locator('.phone')).toHaveAttribute('data-screen', 'home');
  await noFalseLine(j);
});

test('section 3: a check-in from the Home card; his real switches; the download arrives', async () => {
  await openOnScreen(j, '?screen=home');
  await j.locator('[data-action="openCheckin"]').click();
  await j.locator('[data-action="m.pickAndClose"]').nth(2).click();
  await expect(j.locator('[data-action="openCheckin"]')).toContainText('Checked in');
  await openOnScreen(j, '?screen=privacy');
  await expect(j.locator('[data-action="c.toggle"]')).toHaveCount(4);
  const download = j.waitForEvent('download');
  await j.locator('[data-action="downloadData"]').click(); await j.getByLabel(/your passphrase/).fill('correct horse battery'); await j.locator('[data-action="n35.download"]').click(); // SG3, F45: one place to download
  const path = await (await download).path();
  const data = JSON.parse(fs.readFileSync(path!, 'utf8'));
  expect(JSON.stringify(data)).toContain('demo_join_');
  await noFalseLine(j);
});

test('section 5c: man B reports man A\'s real post; the moderator is asked why, then removes it', async () => {
  await openOnScreen(b, '?screen=home');
  const report = b.locator('[data-action="p.open"]', { hasText: A_POST }).locator('xpath=..').locator('[data-action="p.report"]');
  await report.click();
  await b.locator('[data-host-screen="report"] input').fill('rehearsal: synthetic report');
  await b.locator('[data-host-screen="report"] button.primary').click();
  await expect(b.locator('[data-host-screen="report"]')).toContainText('Received.');
  await mod.goto('/moderate');
  await mod.fill('input[name="why"]', 'demo rehearsal');
  await mod.locator('form.why button').click(); // a GET form the page handles itself: no new document loads
  const item = mod.locator('article.item', { hasText: A_POST });
  await expect(item).toBeVisible();
  await item.locator('input[name="note"]').fill('rehearsal removal (synthetic)');
  await item.locator('button[value="removed"]').click();
  await expect(mod.locator('body')).toContainText('Recorded: removed');
  await openOnScreen(b, '?screen=home');
  await expect(b.locator('body')).not.toContainText(A_POST);
  await noFalseLine(mod);
});
