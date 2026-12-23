import { test, expect, type Page, type Browser } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { NUMBERS } from './lines';
import { FALSE_LINES } from './false-lines';
import { goTrulyOffline } from './offline';
import { signInAsDemoModerator, signInAsSyntheticExpert, submitForm } from './targets';

/**
 * L116 — Phase 4 (Amendment 02; Master Plan §2.7): "one perfect path per role, plus the help path and failure
 * handling", run end to end on SYNTHETIC data in one timed rehearsal, offline included, with no false line on screen.
 * The paths are defined in docs/submission/DEMO_PATHS.md; this spec is the rehearsal of exactly those steps.
 * Each step's wall time is written to test-results/demo-rehearsal.json (a machine run, not a human's pace).
 * Needs the database and the seeded demo moderator (CI and the local runner).
 */
const MOD_PASS = process.env.SEED_MOD_PASSPHRASE ?? '';
const steps: { role: string; step: string; ms: number }[] = [];
async function timed<T>(role: string, step: string, fn: () => Promise<T>): Promise<T> {
  const t0 = Date.now();
  const r = await fn();
  steps.push({ role, step, ms: Date.now() - t0 });
  return r;
}
test.afterAll(() => {
  fs.mkdirSync('test-results', { recursive: true });
  fs.writeFileSync(path.resolve('test-results', 'demo-rehearsal.json'), JSON.stringify({ steps, totalMs: steps.reduce((s, x) => s + x.ms, 0) }, null, 2));
});

async function noFalseLine(page: Page) {
  const text = await page.locator('body').innerText();
  for (const re of FALSE_LINES) expect(text, `false line on screen: ${re}`).not.toMatch(re);
}
const call = (page: Page, p: string, body?: unknown) => page.evaluate(async ([u, b]) => {
  const r = await fetch(u as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  return { status: r.status, json: await r.json().catch(() => null) };
}, [p, body] as const);

async function joinThroughTheScreens(page: Page, handle: string) {
  await page.goto('/');
  await page.locator('[data-action="goRole"]').click();
  await page.locator('[data-action="goPopiaMember"]').click();
  await page.locator('[data-action="on28.skip"]').click(); // F22: the short story comes before the notice
  await expect(page.locator('[data-action="pc.toggle"]').first()).toBeVisible(); // all() does not wait for the notice
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'consent');
  await page.locator('[data-action="goAvatar"]').click(); // A2b defaults: app experience + crisis features ON
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();
  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check();
  await page.locator('[data-host-screen="codes"] button.primary').click();
  await page.locator('[data-action="goHome"]:visible').first().click();
  await page.locator('[data-action="n99.skip"]').click(); // F22: the walk-out, once
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
}

test.describe.configure({ mode: 'serial' });

test('the help path: the numbers in one tap, no account, the card small and script-free', async ({ page }) => {
  await timed('help', 'landing → numbers in one tap', async () => {
    await page.goto('/');
    await page.locator('[data-screen-label^="A0"] [data-action="goHelp"]').click(); // the landing screen's own visible button
    await expect(page.locator(NUMBERS).first()).toBeVisible();
  });
  await timed('help', '/help: under 50 KB, no script', async () => {
    const res = await page.request.get('/help');
    const html = await res.text();
    expect(Buffer.byteLength(html)).toBeLessThanOrEqual(50 * 1024);
    expect(html).not.toMatch(/<script/i);
  });
  await noFalseLine(page);
});

test('member, expert, moderator: one story across the roles', async ({ browser }) => {
  const ctx = (b: Browser) => b.newContext({ serviceWorkers: 'block' });
  const health = await (await (await browser.newContext()).request.get('https://localhost:4173/api/health')).json().catch(() => ({}));
  test.skip(!health.accounts || !MOD_PASS, 'NO DATABASE / no SEED_MOD_PASSPHRASE — the rehearsal DID NOT RUN');
  const tag = Math.random().toString(36).slice(2, 8);

  // the expert goes on call first, so the help request has someone to reach
  const exCtx = await ctx(browser); const ex = await exCtx.newPage();
  const expertHandle = await timed('expert', 'verified by a person, signs in with a second factor', () => signInAsSyntheticExpert(ex, { enrolCode: true }));
  expect(expertHandle).toBeTruthy();
  await timed('expert', 'goes on call', async () => {
    await ex.goto('/expert');
    if (!(await ex.locator('form.oncall').innerText()).includes('On call')) await submitForm(ex, ex.locator('form.oncall button'));
    await expect(ex.locator('form.oncall')).toContainText('On call');
  });

  // member: joins through the design's own screens, posts, checks in
  const mCtx = await ctx(browser); const m = await mCtx.newPage();
  const member = 'demo_m_' + tag;
  await timed('member', 'joins: role → notice → consent → handle → codes → home', () => joinThroughTheScreens(m, member));
  const postBody = `Rehearsal post ${tag}: a hard week, but the majita helped.`;
  await timed('member', 'shares in a room', async () => { expect((await call(m, '/api/posts', { roomId: 'father', body: postBody })).status).toBe(200); });
  await timed('member', 'daily check-in', async () => {
    await m.goto('/?screen=home&overlay=checkin');
    await m.locator('[data-action="m.pickAndClose"]').nth(2).click();
    await expect.poll(async () => (await call(m, '/api/me')).json?.checkedInToday).toBe(true);
  });
  await noFalseLine(m);

  // another man reports the post with the button
  const rCtx = await ctx(browser); const r = await rCtx.newPage();
  await r.goto('/');
  expect((await call(r, '/api/auth/signup', { handle: 'demo_r_' + tag, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  await timed('member', 'another man reports the post with the Report button', async () => {
    await r.goto('/?screen=home');
    const btn = r.locator('[data-action="p.open"]', { hasText: postBody }).locator('xpath=..').locator('[data-action="p.report"]');
    await btn.click();
    await r.locator('[data-host-screen="report"] input').fill('rehearsal: synthetic report');
    await r.locator('[data-host-screen="report"] button.primary').click();
    await expect(r.locator('[data-host-screen="report"]')).toContainText('Received.');
  });

  // the help path for a signed-in man: numbers at once, his request reaches the on-call team
  await timed('member', '"I\'m not safe": numbers at once, then "Sent to the on-call team"', async () => {
    await m.goto('/?screen=crisis');
    await m.locator('[data-action="crisisNotSafe"]').click();
    await expect(m.locator(NUMBERS).first()).toBeVisible();
    await expect(m.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team', { timeout: 15_000 });
  });
  await noFalseLine(m);

  // the expert sees it and claims it, then records first contact
  await timed('expert', 'sees the Tier-1 ticket and claims it', async () => {
    await ex.goto('/expert');
    const t = ex.locator('li.ticket.tier1').first();
    await expect(t).toBeVisible();
    await submitForm(ex, t.getByRole('button', { name: /^Claim/ }));
    await expect(ex.locator('li.ticket.mine').first()).toBeVisible();
  });
  await timed('expert', 'records first contact', async () => {
    await submitForm(ex, ex.locator('li.ticket.mine').first().getByRole('button', { name: /First contact made/ }));
    await expect(ex.getByRole('status').first()).toContainText('first contact');
  });
  await noFalseLine(ex);

  // the moderator removes the reported post; the distress queue is a different queue
  const modCtx = await ctx(browser); const mod = await modCtx.newPage();
  await timed('moderator', 'signs in with a second factor', async () => { expect(await signInAsDemoModerator(mod, { fresh: true })).toBe(true); }); // J7: the real form and second factor, never a reused session
  await timed('moderator', 'removes the reported post from the enforcement queue', async () => {
    await mod.goto('/moderate?why=demo%20rehearsal');
    const item = mod.locator('article.item', { hasText: postBody });
    await expect(item).toBeVisible();
    await item.locator('input[name="note"]').fill('rehearsal removal (synthetic)');
    await item.locator('select[name="rule"]').selectOption('shaming');
    await item.locator('button[value="removed"]').click();
    await expect(mod.locator('body')).toContainText('Recorded: removed');
    await mod.goto('/review?why=demo%20rehearsal'); // the distress queue is a different queue
    await expect(mod.locator('body')).not.toContainText(postBody);
    await expect.poll(async () => JSON.stringify((await call(m, '/api/feed')).json)).not.toContain(postBody);
  });
  await noFalseLine(mod);
  for (const c of [exCtx, mCtx, rCtx, modCtx]) await c.close();
});

test('failure handling: no signal at all — the app still opens and the numbers are one tap away', async ({ context, browserName }) => {
  const page = await context.newPage();
  await page.goto('/?screen=home');
  const ready = await page.evaluate(async () => {
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 8000))]); return true; } catch { return false; }
  });
  test.skip(!ready, 'NO SERVICE WORKER — the offline leg DID NOT RUN');
  await timed('failure', 'cold open with no signal: the app, then the numbers in one tap', async () => {
    await goTrulyOffline(context, page, browserName); // L130: proven offline, one way for every engine
    await page.evaluate(() => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = '/?screen=home'; }, 0); });
    let fresh = false;
    for (let i = 0; i < 30 && !fresh; i++) { await page.waitForTimeout(300); fresh = await page.evaluate(() => !(window as unknown as { __old?: boolean }).__old && document.readyState !== 'loading').catch(() => false); }
    if (!fresh) { expect(browserName, 'only WebKit may fail an offline navigation in the test tool').toBe('webkit'); return; }
    await expect(page.locator('[data-screen-label]').first()).toBeVisible();
    await page.locator('[data-action="goHelp"], [data-action="goCrisis"]').or(page.locator('[data-action="tb.go"]', { hasText: /help/i })).first().click(); // L130: Home's route is the Help tab
    await expect(page.locator(NUMBERS).first()).toBeVisible();
  });
  await noFalseLine(page);
});
