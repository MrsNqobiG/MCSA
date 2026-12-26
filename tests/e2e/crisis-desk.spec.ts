import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { pressInView, signInAsDemoModerator, signInAsSyntheticExpert, submitForm } from './targets';
import { findOpenTicket } from './expert-queue';
import cfg from '../../config/crisis-desk.v0.json' with { type: 'json' };

/** PR-07, PR-09, PR-10, PR-13, PR-18, N43: two professionals and one man. At 320 px, axe clean at every step. Synthetic words only. */
async function fits(page: Page, what: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${what}: no sideways scroll`).toBe(true);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${what}: ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}
const post = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => {
  const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [url, body] as const);
async function raise(browser: Browser) {
  const ctx = await browser.newContext(), he = await ctx.newPage(), handle = 'desk' + randomBytes(5).toString('hex');
  await he.goto('/help');
  expect((await post(he, '/api/auth/signup', { handle, passphrase: 'desk spec passphrase', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  const r = await post(he, '/api/crisis/tickets', { source: 'help', hint: 'not_safe', consented: true, askedNow: true, clientRef: crypto.randomUUID() });
  return { ctx, he, handle, ticketId: r.body.ticketId as string };
}
async function onCall(ex: Page) {
  await ex.goto('/expert');
  if (await ex.getByRole('button', { name: 'Go on call' }).count()) await submitForm(ex, ex.getByRole('button', { name: 'Go on call' }));
}

test('a professional claims, keeps, and hands over; the other one accepts and reads the note', async ({ browser }) => {
  const [aCtx, bCtx] = [await browser.newContext(), await browser.newContext()], a = await aCtx.newPage(), b = await bCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(a)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await signInAsSyntheticExpert(b);
  await onCall(a); await onCall(b);
  const bHandle = await b.evaluate(async () => (await (await fetch('/api/me')).json()).handle as string);
  const { ctx, handle, ticketId } = await raise(browser);
  await a.goto('/expert');
  await submitForm(a, (await findOpenTicket(a, ticketId)).locator('form[action="?/claim"] button'));
  await a.goto(`/expert/ticket/${ticketId}`);
  await expect(a.locator('main')).toHaveAttribute('data-screen-code', 'N43');
  await expect(a.locator('[data-renew-by]')).toHaveText(/^About \d+ minutes left\.$/);
  await expect(a.locator('main'), 'no name before a logged reason').not.toContainText(handle);
  await fits(a, 'N43');
  await submitForm(a, a.getByRole('button', { name: 'First contact made' }));
  await expect(a.getByRole('status')).toContainText('first contact made');

  // PR-13
  await a.getByRole('link', { name: 'Open the messages with him' }).click();
  await a.getByLabel(/^Why do you need to read/).fill('synthetic reason');
  await submitForm(a, a.getByRole('button', { name: 'Read the messages' }));
  await expect(a.getByRole('heading', { level: 1 })).toHaveText(`Messages with ${handle}`);
  await a.getByText('Numbers you can give him').click();
  await fits(a, 'PR-13');

  // PR-18
  await a.goto(`/expert/ticket/${ticketId}/end`);
  if (!cfg.closeOn) await expect(a.getByText(/^Switched off until a clinician/)).toBeVisible();
  await fits(a, 'PR-18');
  await a.getByRole('radio', { name: bHandle }).check();
  await a.getByLabel(/^What must they know/).fill('synthetic handover note');
  await submitForm(a, a.getByRole('button', { name: 'Ask them to take over' }));
  await expect(a.getByRole('status')).toContainText('he is still yours');
  await fits(a, 'PR-18 waiting');

  await b.goto('/expert');
  await expect(b.locator('[data-handovers]')).toBeVisible();
  await expect(b.locator('main')).not.toContainText('synthetic handover note');
  await fits(b, 'the queue with an offer');
  await submitForm(b, b.locator('[data-handovers]').getByRole('button', { name: /^Yes, take over/ }).first());
  await expect(b).toHaveURL(new RegExp(`/expert/ticket/${ticketId}$`));
  await b.getByLabel(/^Why do you need to read the handover note/).fill('synthetic reason');
  await submitForm(b, b.getByRole('button', { name: 'Read the note' }));
  await expect(b.getByText('synthetic handover note')).toBeVisible();
  await fits(b, 'N43 after a handover');

  await a.goto('/expert');
  await expect(a.getByText(/^Another professional took over one request from you/)).toBeVisible();
  expect((await a.goto(`/expert/ticket/${ticketId}`))!.status(), 'it is not his any more').toBe(404);
  await a.goto('/expert/alert');
  await expect(a.getByRole('button', { name: 'Open queue' })).toBeVisible();
  await fits(a, 'PR-07');
  await Promise.all([aCtx.close(), bCtx.close(), ctx.close()]);
});

test('the reviewer has five outcomes and none is chosen; a refusal keeps what was written', async ({ browser }) => {
  const ctx = await browser.newContext(), page = await ctx.newPage();
  test.skip(!(await signInAsDemoModerator(page, { fresh: true })), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/review?why=synthetic');
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'PR-10');
  const item = page.locator('article.item').first();
  test.skip(!(await item.count()), 'nothing is waiting in the distress queue on this database');
  expect(await page.locator('input[name="outcome"]:checked').count(), 'none is chosen beforehand').toBe(0);
  for (const name of [/^Bring in a professional/, /^Waiting, follow up/, /^No action needed/]) await expect(item.getByRole('radio', { name })).toBeVisible();
  await expect(item).toContainText('switched off until a clinician and a lawyer');
  await expect(item.getByRole('radio', { name: /^Refer to a service/ }), 'no service is listed yet').toHaveCount(0);
  await fits(page, 'PR-10');
  await item.getByRole('radio', { name: /^Bring in a professional/ }).check();
  await item.getByLabel(/^Why\?/).fill('synthetic reason to keep');
  await pressInView(item.getByRole('button', { name: 'Record' }));
  await expect(page.getByRole('alert')).toHaveText('Not recorded. Pick how urgent it is.');
  await expect(item.getByLabel(/^Why\?/)).toHaveValue('synthetic reason to keep');
  await expect(page.locator('#why'), 'he is not asked again why he opened the queue').toHaveCount(0);
  await ctx.close();
});

test('F288: more than one page waits: he sees how many, reaches the last one, and a decision leaves him where he was', async ({ browser }) => {
  test.setTimeout(90_000);
  const ctx = await browser.newContext(), page = await ctx.newPage();
  test.skip(!process.env.PG_URL_CLINICAL || !(await signInAsDemoModerator(page, { fresh: true })), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL }), who = randomUUID(); await db.connect();
  try {
    // newer than anything else that waits, so these are the last ones
    const ids = (await db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version, created_at) SELECT gen_random_uuid(), $1, 'distress', '{synthetic}', 'v0', now() + g * interval '1 second' FROM generate_series(1, 53) g RETURNING id`, [who])).rows.map((r) => r.id as string);
    const item = (id: string) => page.locator('article.item', { has: page.locator(`input[name="id"][value="${id}"]`) });
    await page.goto('/review?why=synthetic');
    await expect(page.locator('[data-waiting]')).toHaveText(/^Showing 1 to 50 of \d+ waiting, longest waiting first\.$/);
    await expect(item(ids[52])).toHaveCount(0); await expect(page.locator('main')).not.toContainText('Back to the longest waiting');
    await fits(page, 'PR-10, first page');
    for (let i = 0; i < 20 && !(await item(ids[52]).count()); i++) { const was = page.url(); await Promise.all([page.waitForURL((u) => u.href !== was), page.getByRole('link', { name: /^See the next \d+$/ }).first().click()]); }
    await expect(item(ids[52])).toBeVisible(); await expect(page.getByRole('link', { name: /^See the next/ })).toHaveCount(0);
    const here = /^Showing (?!1 to)\d+ to (\d+) of \1 waiting, longest waiting first\.$/; await expect(page.locator('[data-waiting]')).toHaveText(here);
    await fits(page, 'PR-10, last page');
    await item(ids[52]).getByRole('radio', { name: /^No action needed/ }).check(); await item(ids[52]).getByLabel(/^Why\?/).fill('synthetic reason');
    await submitForm(page, item(ids[52]).getByRole('button', { name: 'Record' }));
    await expect(page.getByRole('status')).toHaveText('Recorded: no action needed.'); await expect(item(ids[52])).toHaveCount(0);
    await expect(page.locator('[data-waiting]')).toHaveText(here); // still the last page
    await page.getByRole('link', { name: 'Back to the longest waiting' }).first().click();
    await expect(page.locator('[data-waiting]')).toHaveText(/^Showing 1 to 50 of/);
  } finally { await db.query('DELETE FROM clinical.review_items WHERE account_ref = $1', [who]).catch(() => db.query(`UPDATE clinical.review_items SET status = 'reviewed' WHERE account_ref = $1`, [who])); await db.end(); await ctx.close(); }
});
