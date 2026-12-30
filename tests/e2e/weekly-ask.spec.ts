import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, turn } from './targets';

/** F435 (BM-09, GM-11; Δ135) — he asks his grootman to check in weekly on a Plan. The grootman sees the start and the ticks, never the Plan's name. Real screens. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const };
const TITLE = 'Stop fighting with Sipho';
const clean = async (page: Page) => {
  await page.waitForLoadState();
  for (const theme of ['light', 'dark'] as const) {
    await turn(page, theme); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await turn(page, 'light');
};
const signUp = async (ctx: BrowserContext, origin: string, handle: string) => {
  const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } });
  expect(r.ok(), 'signup').toBeTruthy();
};

test('his own tap asks; the grootman sees the start and each new tick, never the name; a lost send says so; deleting the Plan ends it', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(120_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`wm_${tag}`, `wg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    const [man, g] = await Promise.all(ctxs.map((c) => c.newPage()));
    const sent: string[] = []; man.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.postData() ?? ''); });
    await man.goto('/better-man/plans/new'); await man.getByRole('radio').first().check();
    const box = man.locator('main form').getByRole('textbox'); await box.nth(0).fill(TITLE); await box.nth(1).fill('when I get angry'); await box.nth(2).fill('walk to the gate');
    await man.getByRole('button', { name: 'Start', exact: true }).click(); await expect(man.getByText('Your Plan has started.').first()).toBeVisible();
    await man.goto('/better-man/plans'); await man.getByRole('link', { name: new RegExp(TITLE) }).click(); await expect(man.getByRole('heading', { name: 'Co-signer' })).toBeVisible();
    const card = man.locator('[data-weekly]'), plan = man.url(); await expect(man.getByText('Nobody co-signs this Plan.')).toBeVisible(); await expect(card).toHaveCount(0); // no grootman, nothing to ask

    const pair = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id as string;
    await man.reload(); await expect(card).toContainText(`Ask ${hg} to check in with you every week?`); await clean(man);
    // the send is lost: it says he was not asked, and he was not
    await man.route('**/api/cosign/weekly', (r) => r.abort()); await card.getByRole('button', { name: 'Ask him to check in weekly' }).click(); await expect(card.getByRole('alert')).toContainText('He was not asked.');
    await man.unroute('**/api/cosign/weekly'); await g.goto('/grootman'); await expect(g.getByRole('link', { name: new RegExp(hm) })).not.toContainText('weekly');
    await card.getByRole('button', { name: 'Ask him to check in weekly' }).click(); await expect(card.getByRole('status')).toContainText('0 ticked days'); await expect(card.getByRole('alert')).toHaveCount(0);

    await g.goto('/?screen=notifs'); await g.getByText(`${hm} started a Plan and asks you to check in with him every week.`).first().click(); await g.waitForURL(/\/grootman$/);
    const row = g.getByRole('link', { name: new RegExp(hm) }); await expect(row).toContainText('Asked for a weekly check-in'); await clean(g);
    await row.click(); await g.waitForURL(new RegExp(pair)); await expect(g.locator('main')).toContainText('He asked for a weekly check-in'); await expect(g.locator('main')).toContainText('0 days ticked so far'); await clean(g);

    // a tick on his phone reaches the grootman by itself; a tick with no signal is kept on the phone and goes the next time
    await man.getByRole('button', { name: 'Done', exact: true }).click(); await expect(card.getByRole('status')).toContainText('1 ticked day.');
    await g.reload(); await expect(g.locator('main')).toContainText('1 day ticked so far'); await expect(g.locator('main')).not.toContainText(/Sipho|angry|gate/);
    await db.query('UPDATE operational.weekly_asks w SET days_ticked = 0 FROM operational.accounts a WHERE a.id = w.owner_id AND a.handle = $1', [hm]); // as if that send had been lost
    await man.goto(plan); await expect.poll(async () => (await db.query('SELECT w.days_ticked AS n FROM operational.weekly_asks w JOIN operational.accounts a ON a.id = w.owner_id WHERE a.handle = $1', [hm])).rows[0].n).toBe(1);
    expect(sent.join(' '), 'nothing of the Plan leaves the phone').not.toMatch(/Sipho|angry|gate/);

    // it is with the copies other men have, and goes with the Plan
    await man.goto('/cosign'); await expect(man.locator('main')).toContainText('A weekly check-in, for the Plan you started on'); await expect(man.locator('main')).toContainText(`With ${hg}`); await clean(man);
    await man.goto(plan); await expect(card.getByRole('button', { name: 'Stop asking him' })).toBeVisible();
    await man.getByRole('button', { name: 'Delete', exact: true }).click(); await man.getByRole('button', { name: 'Yes, delete it' }).click(); await man.waitForURL(/\/better-man\/plans$/);
    await g.reload(); await expect(g.locator('main')).not.toContainText('weekly check-in');
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});

test('he stops asking from the Plan: the grootman sees nothing more, and a later tick does not start it again', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`xm_${tag}`, `xg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    const man = await ctxs[0].newPage(), rows = async () => (await db.query('SELECT 1 FROM operational.weekly_asks w JOIN operational.accounts a ON a.id = w.owner_id WHERE a.handle = $1', [hm])).rowCount;
    await man.goto('/better-man/plans/new'); await man.getByRole('radio').first().check();
    const box = man.locator('main form').getByRole('textbox'); await box.nth(0).fill(TITLE); await box.nth(1).fill('on Sunday'); await box.nth(2).fill('call him');
    await man.getByRole('button', { name: 'Start', exact: true }).click(); await expect(man.getByText('Your Plan has started.').first()).toBeVisible();
    await man.goto('/better-man/plans'); await man.getByRole('link', { name: new RegExp(TITLE) }).click();
    const card = man.locator('[data-weekly]'); await card.getByRole('button', { name: 'Ask him to check in weekly' }).click(); await card.getByRole('button', { name: 'Stop asking him' }).click();
    await expect(card.getByRole('button', { name: 'Ask him to check in weekly' })).toBeVisible(); expect(await rows()).toBe(0);
    await man.getByRole('button', { name: 'Done', exact: true }).click(); await expect(man.getByText('Done today. Respect.')).toBeVisible(); await man.reload(); await expect(card).toHaveAttribute('data-weekly', 'off'); expect(await rows()).toBe(0);
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
