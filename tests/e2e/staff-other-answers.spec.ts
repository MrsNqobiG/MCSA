import { randomBytes } from 'node:crypto';
import { test, expect, type Browser } from '@playwright/test';
import pg from 'pg';
import { signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** L990: the answers the first tests of these pages leave out: an admin says no, a ban stays, a link that ran out, a pause, two who agree, and who may not come in at all. The rules are in Tier 1; this is the page. */
const NONE = 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN', tagged = () => randomBytes(4).toString('hex');
async function open(browser: Browser, baseURL: string, n: number) {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const ctx = await Promise.all(Array.from({ length: n }, () => browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } })));
  const man = async (i: number, handle: string) => { expect((await ctx[i].request.post('/api/auth/signup', { headers: { origin: baseURL }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy(); return (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id as string; };
  return { db, ctx, man, close: async () => { await Promise.all(ctx.map((c) => c.close())); await db.end(); } };
}
test('a ban: an admin says no and the man never hears of it; a second look can keep one, and he reads why', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(page)), NONE);
  const { db, ctx, man, close } = await open(browser, baseURL!, 2), t = tagged(), [ha, hb] = ['ona_' + t, 'onb_' + t], ids = [await man(0, ha), await man(1, hb)];
  try {
    const by = (await db.query(`SELECT id FROM operational.accounts WHERE handle = 'Mod_demo'`)).rows[0].id;
    await db.query(`INSERT INTO operational.bans (account_id, reason, to_him, staff_note, asked_by) VALUES ($1, 'synthetic rule', 'synthetic line', 'synthetic', $2)`, [ids[0], by]);
    await page.goto('/moderate/bans'); const a = page.locator(`[data-ban="${ha}"]`); await a.getByLabel(/^Why not/).fill('A pause is enough'); await a.getByRole('button', { name: `No ban for ${ha}` }).click();
    await expect(page.getByRole('status')).toBeVisible(); await expect(a).toContainText('Why the admin said no: A pause is enough'); await expect(a.getByRole('button', { name: /^Yes/ })).toHaveCount(0);
    expect((await ctx[0].request.get('/api/feed')).status()).toBe(200); expect((await db.query('SELECT 1 FROM operational.notifications WHERE account_id = $1', [ids[0]])).rowCount).toBe(0); expect((await db.query('SELECT 1 FROM operational.staff_notices WHERE account_id = $1', [ids[0]])).rowCount).toBe(0);
    // the second man is banned through the page's own press, asks again as he would, and a different admin keeps it
    await db.query(`INSERT INTO operational.bans (account_id, reason, to_him, staff_note, asked_by, decided_by, decided_at, outcome) SELECT $1, 'synthetic rule', 'synthetic line', 'synthetic', $2, NULL, now(), 'agreed'`, [ids[1], by]);
    const his = await ctx[1].newPage(); await his.goto('/banned'); await his.getByLabel('What should they know?').fill('synthetic words'); await his.getByRole('button', { name: 'Ask for a second look' }).click(); await expect(his.getByRole('status')).toContainText('Sent.');
    await page.goto('/moderate/bans'); const b = page.locator(`[data-ban="${hb}"]`); await b.getByLabel('The ban stays').check(); await b.getByLabel('Why (he reads this)').fill('It happened three times'); await b.getByRole('button', { name: /^Send the answer/ }).click();
    await expect(page.getByRole('status')).toContainText('Your answer is sent to him.'); await expect(b).toHaveAttribute('data-state', 'holds'); await expect(b.getByRole('button', { name: /^Send the answer/ })).toHaveCount(0);
    await his.goto('/banned'); await expect(his.locator('main')).toContainText('It happened three times'); await expect(his.getByRole('button', { name: 'Ask for a second look' })).toHaveCount(0); expect((await ctx[1].request.get('/api/feed')).status()).toBe(403);
    await his.goto('/help'); await expect(his.locator('a[href^="tel:"]').first()).toBeVisible();
  } finally { await db.query('DELETE FROM operational.bans WHERE account_id = ANY($1)', [ids]); await db.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [ids]); await close(); }
});
test('a link to join: the admin who made it can not say yes himself, another says no, and one that ran out opens nothing', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(page)), NONE);
  const { db, ctx, man, close } = await open(browser, baseURL!, 2), h = 'oni_' + tagged(), headers = { origin: baseURL! }, id = await man(0, h);
  try {
    const make = async (why: string) => { await page.goto('/admin/invites'); await page.getByLabel(/^Why he should have the role/).fill(why); await page.getByRole('button', { name: 'Make a link' }).click(); return (await page.locator('[data-link]').innerText()).trim(); };
    const old = await make('ran out ' + h); await db.query(`UPDATE operational.staff_invites SET runs_out_at = now() - interval '1 minute' WHERE reason = $1`, ['ran out ' + h]);
    const m = await ctx[0].newPage(); await m.goto(old); await expect(m.locator('main')).toContainText('does not work any more'); await expect(m.getByRole('button', { name: 'Accept and continue' })).toHaveCount(0);
    await m.goto(await make('synthetic ' + h)); await m.getByRole('button', { name: 'Accept and continue' }).click(); await expect(m.getByRole('status')).toContainText('An admin must now agree.');
    const ask = (await db.query('SELECT id FROM operational.approvals WHERE subject_id = $1', [id])).rows[0].id as string;
    await page.goto('/admin/approvals'); const mine = page.locator(`[data-request="${h}"]`); await expect(mine).toBeVisible(); await expect(mine.getByRole('button', { name: /^Say yes/ })).toHaveCount(0);
    expect((await page.request.post('/admin/approvals?/yes', { headers, form: { id: ask }, maxRedirects: 0 })).status()).toBeGreaterThanOrEqual(400);
    const role = async () => (await db.query('SELECT role FROM operational.accounts WHERE id = $1', [id])).rows[0].role; expect(await role()).toBe('member');
    const two = await ctx[1].newPage(); expect(await signInAsSyntheticAdmin(two)).toBeTruthy(); await two.goto('/admin/approvals'); const his = two.locator(`[data-request="${h}"]`);
    await his.getByLabel(/^Why not/).fill('Not enough time yet'); await his.getByRole('button', { name: /^Say no/ }).click(); await expect(two.getByRole('status')).toBeVisible(); expect(await role()).toBe('member'); expect((await ctx[0].request.get('/moderate')).status()).toBe(403);
  } finally { await db.query('DELETE FROM operational.approvals WHERE subject_id = $1', [id]); await db.query('DELETE FROM operational.staff_invites WHERE reason LIKE $1', ['%' + h]); await db.query('DELETE FROM operational.accounts WHERE id = $1', [id]); await close(); }
});
test('one report: a pause from its page holds in that Fireside, and the way to remove it ends in a removal', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), NONE);
  const { db, ctx, man, close } = await open(browser, baseURL!, 1), t = tagged(), h = 'onr_' + t, id = await man(0, h), headers = { origin: baseURL! };
  const seed = async (body: string) => { const p = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', $2) RETURNING id`, [id, body])).rows[0].id as string; return { p, r: (await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason, created_at) VALUES ((SELECT id FROM operational.accounts WHERE role = 'member' AND id <> $1 LIMIT 1), 'post', $2, 'father', 'synthetic', '2020-01-01') RETURNING id`, [id, p])).rows[0].id as string }; };
  try {
    const one = await seed('synthetic pause ' + t), two = await seed('synthetic removal ' + t);
    await page.goto(`/moderate/report/${two.r}?why=e2e`); await page.getByRole('link', { name: 'Keep or remove it, on the reports page' }).click(); const card = page.locator('article.item', { hasText: 'synthetic removal ' + t });
    await card.locator('select[name="rule"]').selectOption('hate'); await card.getByRole('button', { name: /^Remove/ }).click(); await expect(card).toHaveCount(0); expect((await db.query('SELECT hidden FROM operational.posts WHERE id = $1', [two.p])).rows[0].hidden).toBe(true);
    await page.goto(`/moderate/report/${one.r}?why=e2e`); await page.getByLabel('What happens').selectOption('24'); await page.getByLabel('The rule (he reads these words)').selectOption('hate'); await page.locator('form[action*="/step"] button').click();
    await expect(page.getByRole('status')).toContainText('He is paused in this room, and told why. It stays up.'); expect((await db.query('SELECT hidden FROM operational.posts WHERE id = $1', [one.p])).rows[0].hidden).toBe(false);
    const say = (roomId: string) => ctx[0].request.post('/api/posts', { headers, data: { roomId, body: 'synthetic after ' + t } }); expect((await say('father')).ok()).toBe(false); expect((await say('money')).ok(), 'another Fireside').toBe(true);
  } finally { await db.query('DELETE FROM operational.reports WHERE target_ref IN (SELECT id::text FROM operational.posts WHERE account_id = $1)', [id]); await db.query('DELETE FROM operational.accounts WHERE id = $1', [id]); await close(); }
});
test('read again: no reason saves nothing and keeps what he picked; two who agree are told so', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(page)), NONE);
  const { db, man, close } = await open(browser, baseURL!, 1), t = tagged(), id = await man(0, 'onl_' + t);
  try {
    const p = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', $2) RETURNING id`, [id, 'synthetic again ' + t])).rows[0].id as string;
    const r = (await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason, status, decided_by, decided_at, decision_note) SELECT m.id, 'post', $1, 'father', 'synthetic', 'kept', d.id, now() + interval '1 minute', 'synthetic note' FROM operational.accounts d, (SELECT id FROM operational.accounts WHERE role = 'member' AND id <> $2 LIMIT 1) m WHERE d.handle = 'Mod_demo' RETURNING id`, [p, id])).rows[0].id as string;
    const none = await page.request.post('/staff/look-again?read', { headers: { origin: baseURL! }, form: { id: r, would: 'kept', reason: '  ' } }); expect(none.status()).toBe(400); expect((await db.query('SELECT 1 FROM operational.look_agains WHERE report_id = $1', [r])).rowCount).toBe(0);
    await page.goto('/staff/look-again?read'); await expect(page.locator('main')).toContainText('synthetic again ' + t); await page.getByLabel('Keep it up').check(); await page.getByLabel(/^Why/).fill('   '); await page.getByRole('button', { name: 'Save my answer' }).click();
    await expect(page.getByRole('alert')).toBeVisible(); await expect(page.getByLabel('Keep it up')).toBeChecked(); await page.getByLabel(/^Why/).fill('It breaks no rule'); await page.getByRole('button', { name: 'Save my answer' }).click();
    await expect(page.getByRole('status')).toContainText(/^Saved\. The first moderator .* too\.$/);
  } finally { await db.query('DELETE FROM operational.reports WHERE target_ref IN (SELECT id::text FROM operational.posts WHERE account_id = $1)', [id]); await db.query('DELETE FROM operational.accounts WHERE id = $1', [id]); await close(); }
});
test('the wrong role: a member, a professional and nobody signed in get no page and no press; a moderator gets none of the admin pages', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), NONE);
  const { db, ctx, man, close } = await open(browser, baseURL!, 3), h = 'onw_' + tagged(), id = await man(0, h), some = '00000000-0000-4000-8000-000000000000', headers = { origin: baseURL! };
  const mod: [string, string[]][] = [['/moderate', ['decide', 'cover', 'rules', 'autoRules', 'pin', 'pinUp', 'unpin', 'ritual', 'weekly', 'crew', 'rally', 'look']], ['/moderate/man', ['']], ['/moderate/bans', ['yes', 'no', 'back', 'end', 'look']], ['/moderate/held', ['take', 'decide', 'cover']], ['/moderate/burst', ['hold', 'release', 'remove', 'cover']],
    ['/moderate/unchecked', ['decide']], ['/moderate/outside', ['']], ['/moderate/decisions', []], [`/moderate/report/${some}`, ['step', 'ban', 'side', 'cover']], ['/staff/look-again', ['']]], admin: [string, string[]][] = [['/admin/invites', ['make', 'back']], ['/admin/approvals', ['yes', 'no', 'role', 'name', 'back']], ['/admin/access', []]];
  try {
    expect(await signInAsSyntheticExpert(await ctx[1].newPage())).toBeTruthy();
    for (const [who, c, list] of [['a member', ctx[0], [...mod, ...admin]], ['a professional', ctx[1], [...mod, ...admin]], ['nobody', ctx[2], [...mod, ...admin]], ['a moderator', page.context(), admin]] as const) for (const [path, acts] of list) {
      const got = await c.request.get(path + '?why=synthetic', { maxRedirects: 0 }); expect(got.status(), `${who} opens ${path}`).toBe(403); expect(await got.text()).not.toContain(h);
      for (const act of acts) expect((await c.request.post(path + (act && '?/' + act), { headers, form: { id: some }, maxRedirects: 0 })).status(), `${who} presses ${path} ${act}`).toBe(403);
    }
    // the look-up takes a name: his own name tells a member nothing
    const own = await ctx[0].request.post('/moderate/man', { headers, form: { handle: h, why: 'synthetic' } }); expect(own.status()).toBe(403); expect(await own.text()).not.toContain('was told');
  } finally { await db.query('DELETE FROM operational.accounts WHERE id = $1', [id]); await close(); }
});
