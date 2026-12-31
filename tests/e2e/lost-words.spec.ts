import { randomBytes, randomUUID } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { pressInView, signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** L942: stored words that no longer open, on the real pages. Damaged in the database here, as after a lost key. Synthetic people and words. */
test.use({ viewport: { width: 320, height: 640 } });
let sql: pg.Pool;
test.beforeAll(() => { if (process.env.PG_URL_OWNER) sql = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }); });
test.afterAll(async () => { await sql?.end(); });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
async function join(ctx: BrowserContext, origin: string): Promise<string> {
  const handle = 'lw_' + randomBytes(5).toString('hex');
  expect((await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } })).ok(), 'signup').toBeTruthy();
  return handle;
}

test('a goal he shared: a lost suggestion is said, a lost name is said on both sides, and deleting the Plan sends him to his copies', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const origin = baseURL!, opts = { viewport: { width: 320, height: 640 }, serviceWorkers: 'block' as const, ignoreHTTPSErrors: true };
  const [ca, cb] = await Promise.all([browser.newContext(opts), browser.newContext(opts)]), [ha, hb] = [await join(ca, origin), await join(cb, origin)];
  await sql.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT a.id, b.id, 'e2e' FROM operational.accounts a, operational.accounts b WHERE a.handle = $1 AND b.handle = $2`, [ha, hb]);
  const damage = (column: 'title_enc' | 'tweak_enc') => sql.query(`UPDATE operational.goal_shares SET ${column} = $2 WHERE member_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [ha, randomBytes(60)]);
  const a = await ca.newPage(), b = await cb.newPage();
  await a.goto(origin + '/goals');
  await a.getByRole('button', { name: 'Set a goal' }).click();
  await a.getByLabel('Body & fitness').check();
  await a.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await a.getByLabel('When (a time or a place)').fill('before work');
  await a.getByLabel('I will (one tiny step)').fill('walk to the taxi rank');
  await pressInView(a.getByRole('button', { name: 'Save my goal' }));
  await a.locator('details.share summary').first().click();
  await a.locator('input[name="consented"]').check();
  await pressInView(a.getByRole('button', { name: 'Share this goal' }));
  await expect(a.getByRole('status')).toHaveText(/Shared with your grootman/);

  await damage('tweak_enc');
  await a.reload();
  await expect(a.locator('.shared-note')).toContainText('He suggested something, but it could not be opened.');
  await clean(a);

  // the page with his answer: the lost suggestion is said, and there is no empty quote and nothing to "use"
  const cosigned = (at: 'now()' | 'NULL') => sql.query(`UPDATE operational.goal_shares SET cosigned_at = ${at} WHERE member_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [ha]);
  const plan = (await a.getByRole('link', { name: /Guided journal and co-signers/ }).getAttribute('href'))!.match(/\d+$/)![0];
  await a.goto(`${origin}/better-man/plans/cosign/answer?plan=${plan}`);
  await expect(a.locator('main')).toContainText('suggested something, but it could not be opened. The fault is on our side. Your step stays as it is.');
  await expect(a.locator('main blockquote')).toHaveCount(0); await expect(a.getByRole('button', { name: 'Use it' })).toHaveCount(0);
  await clean(a);
  await cosigned('now()'); await a.reload();
  await expect(a.locator('main')).toContainText('He also suggested something, but it could not be opened.');
  await cosigned('NULL');
  await a.goto(origin + '/goals');

  await damage('title_enc');
  await b.goto(origin + '/grootman');
  await b.getByRole('link', { name: new RegExp(ha) }).click();
  const cannot = b.getByText(/^These words could not/);
  await expect(cannot).toBeVisible();
  expect(parseFloat(await cannot.evaluate((e) => getComputedStyle(e).fontSize)), 'read at body size, not as small print').toBeGreaterThanOrEqual(15);
  await expect(b.getByRole('button', { name: /Co-sign|Suggest/ })).toHaveCount(0);
  await clean(b);

  await a.reload();
  await expect(a.locator('main')).toContainText("At least one copy you shared could not be read, so we can't say if it is this goal.");
  await clean(a);
  // he does what the page leads him to: shares it again. The older copy, whose name is lost, is still with the other man
  await a.locator('details.share summary').first().click();
  await a.locator('input[name="consented"]').check();
  await pressInView(a.getByRole('button', { name: 'Share this goal' }));
  await expect(a.getByRole('status')).toHaveText(/Shared with your grootman/);
  await b.reload(); await b.getByRole('button', { name: 'Suggest a tweak' }).first().click(); await expect(b.locator('#gm-said')).toBeFocused(); await expect(b.locator('#gm-said')).toHaveText('Write one line to suggest.');
  await b.locator('.gm-title a').first().click(); await b.locator('#n117-line').fill('SYNTH one line'); await b.getByRole('button', { name: 'Send the suggestion' }).click();
  await expect(b.locator('#cs-said'), 'the page is not loaded anew here, and it still has to be said').toHaveText(/^Your suggestion is saved/); await expect(b.locator('#cs-said')).toBeFocused();
  await a.getByRole('link', { name: /Guided journal and co-signers/ }).click();
  await expect(a.locator('main[data-screen-code="BM-09"] h1')).toHaveText('Walk every morning');
  await pressInView(a.getByRole('button', { name: /^Delete/ }).first());
  await expect(a.getByRole('alert').filter({ hasText: 'Delete this Plan' })).toContainText('The copy you shared goes too. Another copy could not be read and may still be there.');
  await pressInView(a.getByRole('button', { name: /^Yes, delete/ }));
  await expect(a).toHaveURL(/\/cosign\?left=1$/);
  await expect(a.getByRole('alert')).toContainText('The Plan is deleted from this phone, but a copy you shared may not be.');
  await expect(a.getByRole('heading', { name: 'Copies other men have' })).toBeVisible();
  await clean(a);
  await ca.close(); await cb.close();
});

test('a goal deleted on the list: a copy that could not be read is never called taken back', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const origin = baseURL!, opts = { viewport: { width: 320, height: 640 }, serviceWorkers: 'block' as const, ignoreHTTPSErrors: true };
  const [ca, cb] = await Promise.all([browser.newContext(opts), browser.newContext(opts)]), [ha, hb] = [await join(ca, origin), await join(cb, origin)];
  await sql.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT a.id, b.id, 'e2e' FROM operational.accounts a, operational.accounts b WHERE a.handle = $1 AND b.handle = $2`, [ha, hb]);
  const a = await ca.newPage();
  for (const [damagedToo, says] of [[true, 'Goal deleted, and a copy you shared is taken back. Another copy could not be read and may still be there.'], [false, 'Goal deleted from this phone. If you shared it, that copy may still be there.']] as const) {
    await a.goto(origin + '/goals');
    await a.getByRole('button', { name: /Set (a|another) goal|Add a goal/ }).first().click();
    await a.getByLabel('Body & fitness').check();
    await a.getByLabel('Your goal, in your own words').fill('Walk every morning');
    await a.getByLabel('When (a time or a place)').fill('before work');
    await a.getByLabel('I will (one tiny step)').fill('walk to the taxi rank');
    await pressInView(a.getByRole('button', { name: 'Save my goal' }));
    const share = async () => {
      if (!(await a.locator('input[name="consented"]').first().isVisible())) await a.locator('details.share summary').first().click();
      await a.locator('input[name="consented"]').first().check();
      await pressInView(a.getByRole('button', { name: 'Share this goal' }));
      await expect(a.getByRole('status').filter({ hasText: 'Shared with your grootman' })).toBeVisible();
    };
    await sql.query(`DELETE FROM operational.goal_shares WHERE member_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [ha]);
    await share();
    await sql.query(`UPDATE operational.goal_shares SET title_enc = $2 WHERE member_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [ha, randomBytes(60)]);
    await a.reload();
    if (damagedToo) await share();
    await pressInView(a.getByRole('button', { name: /^Delete/ }).first());
    await pressInView(a.getByRole('button', { name: /^Yes, delete/ }));
    await expect(a.locator('main')).toContainText(says);
    await expect(a.getByRole('link', { name: 'See the copies other men have' })).toBeVisible();
    await clean(a);
  }
  await ca.close(); await cb.close();
});

test('his file: when entries could not be opened, the page says the copy is not complete', async ({ page, baseURL }) => {
  await join(page.context(), baseURL!);
  await page.goto('/settings/download-data');
  const go = page.locator('main form button[type="submit"], main button').filter({ hasText: /download/i }).first();
  const pass = page.getByLabel(/passphrase/i);
  if (await pass.count()) await pass.first().fill('correct horse battery');
  await page.route('**/api/me/export', async (r) => { const real = await r.fetch(); await r.fulfill({ response: real, headers: { ...real.headers(), 'x-mcsa-not-opened': '2', 'x-mcsa-lost-for-good': '1' } }); });
  await go.click();
  await expect(page.getByRole('status').filter({ hasText: 'It is not complete. Entries that could not be opened now: 2.' })).toContainText('Entries that are lost for good: 1.');
  await page.unroute('**/api/me/export');
  if (await pass.count()) await pass.first().fill('correct horse battery');
  await go.click();
  await expect(page.getByRole('status').filter({ hasText: 'Your file should download now' })).not.toContainText('not complete');
});

test('a line that was there from the start is what he lands on: sign in again, and a refused claim', async ({ page, browser }) => {
  await page.goto('/signin?again');
  await expect(page.locator('#signin-said')).toBeFocused();
  await clean(page);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), ex = await ctx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'no SEED_MOD_PASSPHRASE — this part DID NOT RUN');
  const m = await (await browser.newContext()).newPage();
  await m.goto('/help');
  expect(await m.evaluate(async () => (await fetch('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }) })).ok)).toBe(true);
  await m.context().close();
  await ex.goto('/expert');
  const form = ex.locator('form[action="?/claim"]').first();
  await form.locator('input[name="ticketId"]').evaluate((e) => { (e as HTMLInputElement).value = ''; });
  await form.locator('button').click();
  await expect(ex.locator('#queue-said')).toBeFocused();
  // the on-call switch says what it did, there too; pressed twice, so the next test finds it as it was
  for (let i = 0; i < 2; i++) {
    const on = (await ex.locator('form[action="?/oncall"] button').textContent())?.trim() === 'Go on call';
    await ex.locator('form[action="?/oncall"] button').click();
    await expect(ex.locator('#queue-said')).toHaveText(on ? 'You are on call now.' : 'You are off call now.'); await expect(ex.locator('#queue-said')).toBeFocused();
  }
  await ex.goto('/expert/alerts'); await ex.locator('form#add').evaluate((f) => (f as HTMLFormElement).submit());
  await expect(ex.locator('main p[role="alert"]')).toBeFocused();
  await ctx.close();
});

test('his messages: what the page has to say after he sends is what the jump lands on', async ({ page, baseURL }) => {
  await join(page.context(), baseURL!); await page.goto('/help');
  expect(await page.evaluate(async () => (await fetch('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe', consented: true, askedNow: true, clientRef: crypto.randomUUID() }) })).ok)).toBe(true);
  await page.goto('/care'); await page.getByLabel('Write a message').fill('   '); await page.getByRole('button', { name: 'Send' }).click();
  await expect(page).toHaveURL(/#messages$/); await expect(page.locator('#messages')).toBeFocused(); await expect(page.locator('#messages')).toHaveText('Write something first.');
  await clean(page);
});

test('a wrong recovery code, a wrong first code of an authenticator app, and an answer to a note: each says so where the page lands', async ({ page, browser, baseURL }) => {
  const handle = await join(page.context(), baseURL!); await page.context().clearCookies(); await page.goto('/recover');
  await page.getByLabel('Handle').fill(handle); await page.getByLabel('Recovery code').fill('AAAA-AAAA-AAAA-AAAA'); await page.getByLabel('New passphrase').fill('synthetic new words'); await page.getByRole('button', { name: 'Change my passphrase' }).click();
  await expect(page.locator('#recover-said')).toBeFocused(); await expect(page.locator('#recover-said')).not.toHaveText('');
  const opts = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true }, [ce, ca, cm] = await Promise.all([browser.newContext(opts), browser.newContext(opts), browser.newContext(opts)]);
  try {
    // a professional with no second factor yet
    const ex = await ce.newPage(); expect((await ce.request.post(baseURL! + '/api/auth/signup', { data: { handle: 'lx_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: baseURL! } })).ok()).toBe(true);
    await ex.goto('/mfa/enrol'); await ex.locator('input[name="code"]').fill('000000'); await ex.locator('form:has(input[name="code"]) button').click(); await expect(ex.locator('#enrol-said')).toBeFocused();
    // the desk where notes to the team are answered
    const man = await join(cm, baseURL!), words = 'synthetic note ' + randomBytes(4).toString('hex'), ad = await ca.newPage(); expect((await cm.request.post(baseURL! + '/api/contact', { data: { topic: 'idea', words, ref: randomUUID() }, headers: { origin: baseURL! } })).ok()).toBe(true);
    test.skip(!(await signInAsSyntheticAdmin(ad)), 'no admin — this part DID NOT RUN'); await ad.goto('/admin/contact'); const note = ad.locator('li', { hasText: words }); await expect(note).toContainText(man); await note.getByLabel(/^Your answer to/).fill('synthetic answer'); await note.getByRole('button', { name: 'Send answer' }).click(); await expect(ad.locator('#desk-said')).toBeFocused();
  } finally { await Promise.all([ce.close(), ca.close(), cm.close()]); }
});
