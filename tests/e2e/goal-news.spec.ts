import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, turn } from './targets';

/** F440 (GM-22) — he shows his grootman how a co-signed goal is going, by his own press; the grootman reads it and can write back. Real screens at 320 px. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const };
const TITLE = 'Walk before work', LINE = 'Synthetic: mornings are easier';
const clean = async (page: Page) => {
  await page.waitForLoadState();
  for (const theme of ['light', 'dark'] as const) {
    await turn(page, theme); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await turn(page, 'light');
};

test('new days stay on his phone until he presses; the grootman then sees them, and he can take them back', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  const tag = randomBytes(4).toString('hex'), [hm, hg] = [`nm_${tag}`, `ng_${tag}`], db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL })));
  try {
    for (const [i, handle] of [hm, hg].entries()) expect((await ctxs[i].request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: baseURL! } })).ok()).toBe(true);
    const pair = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id as string;
    const [man, g] = await Promise.all(ctxs.map((c) => c.newPage()));
    // he starts a goal on his phone and shares it with his grootman, who co-signs
    await man.goto('/better-man/plans/new'); await man.getByRole('radio').first().check();
    const box = man.locator('main form').getByRole('textbox'); await box.nth(0).fill(TITLE); await box.nth(1).fill('I wake up'); await box.nth(2).fill('walk to the gate');
    await man.getByRole('button', { name: 'Start', exact: true }).click(); await expect(man.getByText('Your Plan has started.').first()).toBeVisible();
    await man.goto('/goals'); await man.locator('details.share summary').click(); await man.locator('details.share input[name=consented]').check(); await man.getByRole('button', { name: 'Share this goal', exact: true }).click(); await expect(man.locator('.shared-note')).toContainText('Shared with your grootman.');
    await man.goto('/cosign'); await expect(man.locator('main')).toContainText(TITLE); const show = man.getByRole('link', { name: `Show him how it's going: ${TITLE}` }); await expect(show).toHaveCount(0); // not co-signed yet
    await g.goto('/grootman/requests'); await g.getByRole('link', { name: new RegExp(TITLE) }).click(); await g.getByRole('button', { name: 'Co-sign' }).click(); await expect(g.getByRole('status')).toContainText('Co-signed.');
    await expect(g.locator('main')).toContainText("The days don't move here by themselves."); const respect = g.getByRole('link', { name: 'Send a word of respect' }), goal = g.url(); await expect(respect).toHaveCount(0); // his inbox is not earned yet, and they never wrote
    await db.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) SELECT LEAST(m.id, g.id), GREATEST(m.id, g.id), m.id FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]); await g.reload(); await expect(respect).toBeVisible(); await clean(g);

    // he ticks a day: nothing goes by itself
    await man.goto('/better-man/plans'); await man.getByRole('link', { name: new RegExp(TITLE) }).click(); await man.getByRole('button', { name: 'Done', exact: true }).click(); await expect(man.getByText('Done today. Respect.')).toBeVisible();
    await g.reload(); await expect(g.locator('[data-screen-code="GM-22"]')).toHaveCount(0);
    await man.goto('/cosign'); await clean(man); await show.click(); await man.waitForURL(/\/cosign\/mine\//); const page = man.url();
    await expect(man.locator('main')).toContainText('1 day showed up so far.'); await expect(man.locator('[data-news]')).toContainText('Nothing since.'); await clean(man);

    // the send is lost: his words stay, nothing is claimed
    const line = man.getByRole('textbox'), send = man.getByRole('button', { name: `Show ${hg}` }), said = man.locator('#gn-said');
    await line.fill(LINE); await man.route('**/cosign/mine/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue())); await send.click(); await expect(said).toContainText("can't say if that went through"); await expect(line).toHaveValue(LINE);
    await man.unroute('**/cosign/mine/**'); await send.click(); await expect(said).toHaveText('Sent. He can see it now.'); await expect(said).toBeFocused(); await expect(man.locator('[data-news]')).toContainText(`You wrote: ${LINE}`); await expect(line).toHaveValue('');

    await expect.poll(async () => (await db.query(`SELECT count(*)::int AS n FROM operational.notifications n JOIN operational.accounts a ON a.id = n.account_id WHERE a.handle = $1 AND n.why = 'goalNews'`, [hg])).rows[0].n).toBe(1);
    await g.goto('/?screen=notifs'); await g.getByText(`${hm} showed you how a goal you co-signed is going.`).first().click(); await g.waitForURL(/\/grootman\/requests$/);
    await expect(g.getByRole('link', { name: new RegExp(TITLE) })).toContainText('He showed you how it goes'); await g.getByRole('link', { name: new RegExp(TITLE) }).click();
    const news = g.locator('[data-screen-code="GM-22"]'); await expect(news).toContainText('He is busy with it. 1 day showed up so far.'); await expect(news).toContainText(`He wrote: ${LINE}`); await clean(g);
    await g.goto(`/grootman/${pair}`); await expect(g.locator('main')).toContainText('Since then: He is busy with it.'); await clean(g);

    // he rests it: nobody says he failed. Then he takes it all back
    await man.goto('/better-man/plans'); await man.getByRole('link', { name: new RegExp(TITLE) }).click(); await man.getByRole('button', { name: 'Pause', exact: true }).click(); await expect(man.getByRole('button', { name: /Pick it up|Resume|again/i }).first()).toBeVisible();
    await man.goto(page); await expect(man.locator('form.send')).toContainText('You are resting it for now.'); await send.click(); await expect(said).toHaveText('Sent. He can see it now.');
    await g.goto(goal); await expect(news).toContainText('He is resting it for now. That is his call.'); await expect(g.locator('main')).not.toContainText(/fail|behind|missed/i);
    await respect.click(); await g.waitForURL(/\/messages/);
    await man.getByRole('button', { name: 'Take this back' }).click(); await expect(said).toContainText('Taken back.'); await g.goto(goal); await expect(news).toHaveCount(0);

    // on a phone without the goal there is nothing to send, and it says so; another man's address is nobody's
    await man.goto('/goals'); const other = await browser.newContext({ ...VP, baseURL }); await other.addCookies(await ctxs[0].cookies()); const p2 = await other.newPage(); await p2.goto(page); await expect(p2.locator('main')).toContainText("This goal isn't on this phone"); await expect(p2.locator('form.send')).toHaveCount(0); await clean(p2); await other.close();
    expect((await g.goto(page))!.status()).toBe(404);
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[hm, hg]]); await db.end(); }
});
