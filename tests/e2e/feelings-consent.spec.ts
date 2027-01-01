import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * L709 (class A, POPIA s11(2)(b)): the "feelings" special-information consent can be SEEN, WITHDRAWN and GIVEN AGAIN from
 * the privacy centre (S2). Signed in via the API (like switch-role). Withdrawal must propagate (the check-in is turned
 * away) and never gate help. Signed out, the card renders no state. Needs a database; skips loudly otherwise.
 */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

test('signed out: the feelings card shows no state', async ({ page }) => {
  await page.goto('/?screen=privacy');
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'privacy');
  await expect(page.locator('[data-action="feelings.withdraw"], [data-action="feelings.grant"]')).toHaveCount(0);
});

test('a man sees, withdraws and gives again his feelings consent; withdrawal stops the check-in but never help', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — the feelings-consent e2e DID NOT RUN');

  const handle = 'feel_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/');
  const st = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle);
  expect(st).toBe(200);

  // granted at sign-up: the card shows "On", a wording version, and a Withdraw control; a check-in is accepted
  await page.goto('/?screen=privacy');
  const card = page.locator('.feelings');
  await expect(card).toBeVisible();
  await expect(card.locator('.ver')).toContainText(/[0-9a-f]{16}/);
  expect((await call(page, '/api/checkin', { moodId: 'okay' })).status).toBe(200);

  // WITHDRAW — one honest confirmation in the host panel, then confirm
  await page.locator('[data-action="feelings.withdraw"]').click();
  const panel = page.locator('[data-host-screen="feelings-withdraw"]');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('help page keeps working'); // help is never gated by this consent
  await page.locator('[data-action="confirmWithdrawFeelings"]').click();

  // the card updates IN SESSION, no reload (quality-gate blocker: the re-read must land after the write): it flips to the
  // withdrawn state, showing a Give-again button and hiding the "words you agreed to" version line.
  await expect(page.locator('[data-action="feelings.grant"]')).toBeVisible();
  await expect(card.locator('.state')).toContainText('Withdrawn');
  await expect(card.locator('.ver')).toHaveCount(0);
  // propagation: GET shows withdrawn, the check-in is turned away, help still works
  expect((await call(page, '/api/consent')).json?.feelings?.granted).toBe(false);
  expect((await call(page, '/api/checkin', { moodId: 'okay' })).status).toBe(403);
  await page.goto('/?screen=help');
  await expect(page.locator(NUMBERS).first()).toBeVisible();

  // GIVE AGAIN — explicit: the re-grant panel names the purposes (informed consent), the A2 sentence, a tick, and a button
  // that does nothing until ticked.
  await page.goto('/?screen=privacy');
  await page.locator('[data-action="feelings.grant"]').click();
  const grant = page.locator('[data-host-screen="feelings-grant"]');
  await expect(grant).toBeVisible();
  await expect(grant.locator('.feelings-purposes')).toContainText('aggregate counts'); // the A2 purposes are present at the moment of consent, so "the purposes above" has its antecedent
  const confirm = page.locator('[data-action="confirmGrantFeelings"]');
  await expect(confirm).toBeDisabled(); // not until he ticks the sentence
  await grant.locator('input[type="checkbox"]').check();
  await expect(confirm).toBeEnabled();
  await confirm.click();

  // the card updates IN SESSION: back to the granted state, and the check-in is accepted once more
  await expect(page.locator('[data-action="feelings.withdraw"]')).toBeVisible();
  await expect(card.locator('.state')).toContainText('On.');
  expect((await call(page, '/api/consent')).json?.feelings?.granted).toBe(true);
  expect((await call(page, '/api/checkin', { moodId: 'okay' })).status).toBe(200);
});

/** L942 (POPIA s11(2)(b)): a check-in that waits on the phone rests on the yes he takes back, so it goes then and there */
const MOOD = '[data-action="m.pickAndClose"]', HELP = '/api/crisis/tickets';
const waiting = (page: Page) => page.evaluate(() => new Promise<number>((ok, no) => { const r = indexedDB.open('mcsa-queue'); r.onerror = () => no(r.error); r.onsuccess = () => { const q = r.result.transaction('items').objectStore('items').count(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; }));
for (const face of [2, 0]) test(`he takes his yes back while a check-in waits here (face ${face}): it is deleted unsent, a later yes does not send it, and his request for help stays`, async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json(); test.skip(!health.accounts, 'NO DATABASE — the feelings-consent e2e DID NOT RUN');
  await page.goto('/');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'feel_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  let asked = 0; await page.route('**/api/checkin', (r) => { asked++; return r.fulfill({ status: 503, json: { ok: false, reason: 'not_kept' } }); }); await page.route('**' + HELP, (r) => r.abort());
  await page.goto('/?screen=home'); await page.locator('[data-action="openCheckin"]').first().click(); await page.locator(MOOD).nth(face).click();
  if (face === 0) { await page.locator('[data-host="help-not-safe"] button').click(); await expect(page.locator('[data-host="ticket-status"]')).toContainText('Saved on this phone'); }
  const requests = face === 0 ? 1 : 0; await expect.poll(() => waiting(page)).toBe(1 + requests);
  await page.goto('/?screen=privacy'); await page.waitForTimeout(500); await page.locator('[data-host-screen="queued"] button').last().click({ timeout: 2000 }).catch(() => {});
  await page.locator('[data-action="feelings.withdraw"]').click(); await expect(page.locator('[data-host-screen="feelings-withdraw"]')).toContainText('One that is still waiting on this phone is deleted, not sent.');
  await page.locator('[data-action="confirmWithdrawFeelings"]').click(); await expect(page.locator('.feelings .state')).toContainText('Withdrawn');
  await expect.poll(() => waiting(page)).toBe(requests); await expect(page.locator('[data-host="sync-status"]')).not.toContainText(/Sent|The fault is on our side/);
  await page.locator('[data-action="feelings.grant"]').click(); await page.locator('[data-host-screen="feelings-grant"] input[type="checkbox"]').check(); await page.locator('[data-action="confirmGrantFeelings"]').click(); await expect(page.locator('.feelings .state')).toContainText('On.');
  const before = asked; await page.goto('/?screen=home'); await page.waitForTimeout(1500); expect(asked, 'nothing of it is sent').toBe(before); expect(await waiting(page)).toBe(requests);
});
