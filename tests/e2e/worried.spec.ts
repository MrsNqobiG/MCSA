import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import { signInAsDemoModerator, signInAsSyntheticExpert, submitForm } from './targets';
import { NUMBERS } from './lines';
import cfg from '../../config/worried.v0.json' with { type: 'json' };
import copy from '../../config/worried-page.v0.json' with { type: 'json' };

/** "I'm worried about him", from the man who sends it to the professional who reads it. At 320 px, axe clean at every step. Synthetic words only. */
const name = () => 'wor' + randomBytes(5).toString('hex');
async function signUp(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ handle: h, passphrase: 'worried spec passphrase', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
}
async function fits(page: Page, what: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${what}: no sideways scroll`).toBe(true);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${what}: ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}
const numbersBefore = (page: Page, sel: string) => page.evaluate(([n, f]) =>
  Boolean(document.querySelector(n)!.compareDocumentPosition(document.querySelector(f)!) & Node.DOCUMENT_POSITION_FOLLOWING), [NUMBERS, sel] as const);
async function two(browser: Browser) {
  const him = name(), ctx = await browser.newContext(), hisCtx = await browser.newContext();
  const he = await hisCtx.newPage(); await signUp(he, him);
  const page = await ctx.newPage(); await signUp(page, name());
  return { him, he, page, done: async () => { await ctx.close(); await hisCtx.close(); } };
}
/** claims and reads the worry about him. Other tests send worries at the same time, so one about another man is put back. */
async function claimHis(ex: Page, him: string) {
  await ex.goto('/expert');
  if (await ex.getByRole('button', { name: 'Go on call' }).count()) await submitForm(ex, ex.getByRole('button', { name: 'Go on call' }));
  for (let i = 0; i < 6; i++) {
    await ex.goto('/expert');
    await ex.locator('a[data-worries]').click();
    await expect(ex.getByRole('heading', { level: 1 })).toHaveText('Worried about a man');
    await expect(ex.locator('main'), 'no name before a claim').not.toContainText(him);
    const claim = ex.locator('form[action="?/claim"] button'), n = await claim.count();
    if (!n) continue;
    await submitForm(ex, claim.nth(Math.max(0, n - 1 - i))); // the newest first
    if (!/\/expert\/worries\/[0-9a-f-]{36}$/.test(ex.url())) continue;
    await expect(ex.locator('main')).not.toContainText(him);
    await ex.getByLabel(/^Why do you need to read this/).fill('synthetic reason');
    await submitForm(ex, ex.getByRole('button', { name: 'Read who it is about' }));
    if ((await ex.getByRole('heading', { level: 1 }).textContent()) === `Someone is worried about ${him}`) return;
    await submitForm(ex, ex.getByRole('button', { name: 'Put it back' }));
  }
  throw new Error('the worry about him was not found');
}

test('he sends it, and the professional who claims it reads it, puts nothing in front of the numbers, and closes it', async ({ browser }) => {
  const exCtx = await browser.newContext(), ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const { him, page, done } = await two(browser), words = `synthetic ${name()}`;
  await page.goto(`/worried?from=message&handle=${him}`);
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'MS-16');
  await expect(page.getByLabel('His name in MCSA')).toHaveValue(him);
  expect(await numbersBefore(page, 'textarea'), 'the numbers come first').toBe(true);
  await fits(page, 'MS-16');
  await page.getByLabel(/^What worries you/).fill(words);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sent');
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'MS-17');
  await expect(page.getByRole('status')).toContainText("can't say when");
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await expect(page.getByRole('link', { name: copy.danger })).toHaveAttribute('href', '/help/someone-else');
  await fits(page, 'MS-17');

  await claimHis(ex, him);
  await expect(ex.getByText(words)).toBeVisible();
  if (!cfg.askOn) await expect(ex.locator('[data-screen-code="PR-12"]')).toContainText('Switched off until a clinician and a lawyer have signed it');
  await fits(ex, 'PR-11 open');
  await ex.getByLabel(/^Why\? \(kept/).fill('synthetic: nothing more needed');
  await submitForm(ex, ex.getByRole('button', { name: 'Record: no action' }));
  await expect(ex.getByRole('status')).toHaveText('Recorded. That worry is closed.');
  await fits(ex, 'PR-11 list');
  await exCtx.close(); await done();
});

test('refused or no answer: he reads that it was not sent, his words stay, the numbers stay', async ({ browser }) => {
  const { him, page, done } = await two(browser);
  await page.goto('/worried');
  await page.getByLabel('His name in MCSA').fill('nobody_by_this_name');
  await page.getByLabel(/^What worries you/).fill('synthetic words to keep');
  const send = page.getByRole('button', { name: 'Send', exact: true }), alert = page.getByRole('alert');
  await send.click();
  await expect(alert).toHaveText(copy.refused.not_found);
  await expect(page.getByLabel(/^What worries you/)).toHaveValue('synthetic words to keep');
  await page.getByLabel('His name in MCSA').fill(him);
  await page.route(/\/worried\?/, (r) => (r.request().method() === 'POST' ? r.abort('connectionfailed') : r.continue()));
  await send.click();
  await expect(alert).toHaveText(copy.refused.noSignal);
  await page.unroute(/\/worried\?/);
  await page.route(/\/worried\?/, (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 500, contentType: 'text/html', body: 'down' }) : r.continue()));
  await send.click();
  await expect(alert).toHaveText(/^Not sent/);
  await expect(page.getByLabel(/^What worries you/)).toHaveValue('synthetic words to keep');
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await fits(page, 'MJ-14 refused');
  await page.unroute(/\/worried\?/);
  await send.click();
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'MS-17');
  await done();
});

test('our side is silent: after a while he is told that we do not know, and sending again is one message', async ({ browser }) => {
  const { him, page, done } = await two(browser);
  await page.goto(`/worried?from=grootman&handle=${him}`, { waitUntil: 'networkidle' }); // the wait below is the script's
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'GM-23');
  let let_go = () => {};
  const held = new Promise<void>((r) => { let_go = r; });
  await page.route(/\/worried\?/, async (r) => { if (r.request().method() !== 'POST') return r.continue(); await r.fetch().catch(() => {}); await held; await r.abort().catch(() => {}); });
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText(copy.refused.unknown, { timeout: 20_000 });
  let_go();
  await page.unroute(/\/worried\?/);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'GM-24');
  await expect(page.getByText(copy.lookAfterYourself)).toBeVisible();
  await done();
});

test('without scripts, and signed out: the form still answers in words, numbers first', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false }), page = await ctx.newPage();
  await page.goto('/worried?handle=someone_synthetic');
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.getByLabel(/^What worries you/).fill('synthetic: no script');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText(copy.refused.signedOut);
  await expect(page.getByLabel(/^What worries you/)).toHaveValue('synthetic: no script');
  await ctx.close();
});

test('a staff moderator learns only that a flag is open for the man in a report (MD-14)', async ({ browser }) => {
  const modCtx = await browser.newContext(), mod = await modCtx.newPage();
  test.skip(!(await signInAsDemoModerator(mod)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const { him, page, done } = await two(browser);
  await page.goto(`/worried?handle=${him}`);
  await page.getByLabel(/^What worries you/).fill('synthetic: not for moderators');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sent');
  expect(await page.evaluate(async (h) => (await fetch('/api/reports', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'member', ref: h, reason: 'synthetic' }) })).status, him)).toBeLessThan(300);
  await mod.goto('/moderate?why=synthetic');
  await expect(mod.locator('main')).not.toContainText('not for moderators');
  await mod.locator('article.item', { hasText: him }).getByRole('link', { name: /worried flag/ }).click();
  await expect(mod.locator('[data-screen-code="MD-14"]')).toContainText('A worried flag exists for this member.');
  await expect(mod.locator('main')).not.toContainText(/not for moderators/);
  await expect(mod.locator('main')).not.toContainText(him);
  await fits(mod, 'MD-14');
  await modCtx.close(); await done();
});

test('the question page (HP-06): numbers first; nothing waiting says so', async ({ browser }) => {
  const ctx = await browser.newContext(), page = await ctx.newPage();
  await page.goto('/care/question');
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await fits(page, 'HP-06 signed out');
  await signUp(page, name());
  await page.goto('/care/question');
  await expect(page.getByText('There is no question waiting for you.')).toBeVisible();
  await fits(page, 'HP-06 none');
  await ctx.close();
});

// Runs by itself the day the question is switched on (config/worried.v0.json). Until then: tests/tier1/worried-pages.test.ts.
if (cfg.askOn) test('asked, he says not now, then yes: only then a conversation opens (HP-06, PR-12)', async ({ browser }) => {
  const exCtx = await browser.newContext(), ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const { him, he, page, done } = await two(browser);
  await page.goto(`/worried?handle=${him}`);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sent');
  await claimHis(ex, him);
  await submitForm(ex, ex.getByRole('button', { name: 'Send the question' }));
  await expect(ex.locator('[data-screen-code="PR-12"]')).toContainText('He has not opened it');
  await fits(ex, 'PR-12 sent');
  await he.goto('/?screen=notifs');
  await he.getByRole('link', { name: 'MCSA has a question for you.' }).click();
  await expect(he.getByRole('heading', { name: cfg.ask.question })).toBeVisible();
  await expect(he.locator('main')).not.toContainText(/worr/i);
  await fits(he, 'HP-06 asked');
  await submitForm(he, he.getByRole('button', { name: cfg.ask.no }));
  await expect(he.getByRole('status')).toContainText('not now');
  await fits(he, 'HP-06 not now');
  await ex.reload();
  await expect(ex.locator('[data-screen-code="PR-12"]')).toContainText('He said not now');
  await submitForm(he, he.getByRole('button', { name: cfg.ask.yes }));
  await expect(he).toHaveURL(/\/care\?t=/);
  await ex.reload();
  await ex.getByRole('link', { name: 'Open the messages with him' }).click();
  await expect(ex.getByText('He said yes to a check-in')).toBeVisible();
  await exCtx.close(); await done();
});

test('a slow phone: what he typed before the page\'s script arrived is still there after it', async ({ page }) => {
  let go = () => {};
  const late = new Promise<void>((r) => { go = r; });
  await page.route(/\/_app\/immutable\/.*\.js/, async (r) => { await late; await r.continue().catch(() => {}); });
  await page.goto('/worried', { waitUntil: 'commit' });
  await page.getByLabel('His name in MCSA').fill('someone_synthetic');
  await page.getByLabel(/^What worries you/).fill('synthetic: typed early');
  const before = await page.locator('input[name=ref]').inputValue();
  go();
  await expect.poll(() => page.locator('input[name=ref]').inputValue(), 'the script has arrived').not.toBe(before);
  await expect(page.getByLabel('His name in MCSA')).toHaveValue('someone_synthetic');
  await expect(page.getByLabel(/^What worries you/)).toHaveValue('synthetic: typed early');
});
