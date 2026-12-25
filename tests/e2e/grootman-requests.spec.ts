import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/**
 * F144 (GM-19 to GM-22, N117) — the grootman's own side of a co-sign request, through the real screens and the real server:
 * his list, one line, a co-sign, "Not me this time", and what the man then sees. A failed or lost answer never loses his words.
 */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null)))); // colours fade between the two looks
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
async function signUp(ctx: BrowserContext, origin: string, handle: string) {
  const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } });
  expect(r.ok(), 'signup').toBeTruthy();
}
async function planSent(page: Page, title: string, him: string): Promise<string> {
  await page.goto('/better-man/plans/new');
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill(title);
  await page.getByLabel('When…').fill('Sunday comes');
  await page.getByLabel('I will…').fill('walk with my son');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d+/);
  const id = page.url().match(/plans\/(\d+)/)![1];
  await page.goto(`/better-man/plans/cosign/choose?plan=${id}`);
  await expect(page.getByRole('radio', { name: `Your grootman, ${him}` })).toBeChecked();
  await page.locator('input[name="consented"]').check();
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('main[data-screen-code="BM-07"]')).toContainText(`Sent to ${him}.`);
  return id;
}

test('a grootman answers his men: a line, a co-sign, and "Not me this time"; the man sees each and carries on', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(150_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg, hx] = [`ga_${tag}`, `gb_${tag}`, `gc_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1, 2].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    for (const [i, h] of [hm, hg, hx].entries()) await signUp(ctxs[i], origin, h);
    const [man, groot, other] = await Promise.all(ctxs.map((c) => c.newPage()));
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    const row = async (title: string) => { // by order sent: the words are encrypted, so a title is never searched for
      const { rows } = await db.query(`SELECT s.id, s.mentorship_id, s.cosigned_at, s.declined_at, s.tweak_enc IS NOT NULL AS tweak FROM operational.goal_shares s JOIN operational.accounts a ON a.id = s.member_id WHERE a.handle = $1 ORDER BY s.created`, [hm]);
      return rows[['Call my father', 'Save a little'].indexOf(title)];
    };

    // nothing yet: said plainly
    await groot.goto('/grootman/requests');
    await expect(groot.getByRole('status')).toContainText('Nothing is waiting for you.');
    await clean(groot);

    const p1 = await planSent(man, 'Call my father', hg);
    const p2 = await planSent(man, 'Save a little', hg);

    await groot.goto('/grootman');
    await expect(groot.getByRole('link', { name: 'Co-sign requests (2 waiting)' })).toBeVisible();
    await clean(groot);
    await groot.getByRole('link', { name: /Co-sign requests/ }).click();
    await expect(groot.locator('main[data-screen-code="GM-19"] li')).toHaveCount(2);
    await clean(groot);

    await groot.goto(`/grootman/${(await row('Save a little')).mentorship_id}`); // the same goals, on the man's own page
    await expect(groot.locator('main li')).toHaveCount(2);
    await clean(groot);
    await groot.goto('/grootman/requests');

    // GM-20: the answer is lost on the way: his line stays, and nothing is claimed; then it goes through
    await groot.getByRole('link', { name: /Call my father/ }).click();
    await expect(groot.getByRole('heading', { name: `${hm} asked you to co-sign a goal` })).toBeVisible();
    await clean(groot);
    const url = groot.url();
    expect((await other.goto(url))?.status(), 'another man').toBe(404);
    await groot.route('**/grootman/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
    await groot.getByLabel('Suggest a tweak (one line)').fill('call him on Sunday afternoon');
    await groot.getByRole('button', { name: 'Send the suggestion' }).click();
    await expect(groot.getByRole('alert')).toContainText("can't say if that went through");
    await expect(groot.getByLabel('Suggest a tweak (one line)')).toHaveValue('call him on Sunday afternoon');
    expect((await row('Call my father')).tweak).toBe(false);
    await groot.unroute('**/grootman/**');
    await groot.getByRole('button', { name: 'Send the suggestion' }).click();
    await expect(groot.locator('#n117-said')).toHaveText('Sent. He decides whether to use it.');
    await expect(groot.locator('#n117-said')).toBeFocused();
    await expect(groot.getByRole('button', { name: 'Not me this time' })).toHaveCount(0);
    expect((await row('Call my father')).tweak).toBe(true);
    await clean(groot);
    await man.goto(`/better-man/plans/cosign/answer?plan=${p1}`);
    await expect(man.locator('main')).toContainText('call him on Sunday afternoon');

    // GM-22: co-signed; the days are the ones he shared, and the page says they don't move
    await groot.getByRole('button', { name: 'Co-sign', exact: true }).click();
    await expect(groot.locator('main')).toHaveAttribute('data-answer', 'cosigned');
    await expect(groot.locator('main')).toContainText("The days don't move here.");
    await groot.reload();
    await expect(groot.locator('main')).toContainText('You co-signed this goal. Respect.');
    expect((await row('Call my father')).cosigned_at).not.toBeNull();
    await clean(groot);

    // GM-21: he steps aside
    await groot.getByRole('link', { name: 'All requests' }).click();
    await groot.getByRole('link', { name: /Save a little/ }).click();
    await groot.getByRole('button', { name: 'Not me this time' }).click();
    await expect(groot.locator('main')).toHaveAttribute('data-answer', 'declined');
    await expect(groot.getByRole('button', { name: 'Co-sign', exact: true })).toHaveCount(0);
    expect((await row('Save a little')).declined_at).not.toBeNull();
    await clean(groot);
    await groot.goto('/grootman/requests');
    await expect(groot.locator('main')).not.toContainText('Save a little');
    await expect(groot.locator('main')).toContainText('You co-signed');

    // the man: told in his notifications, the Plan carries on, and the same grootman is not offered again
    await expect.poll(async () => man.evaluate(async () => JSON.stringify(await (await fetch('/api/notifications')).json()))).toContain(`${hg} can't co-sign this one. Your Plan carries on.`);
    await man.goto(`/better-man/plans/cosign/answer?plan=${p2}`);
    await expect(man.locator('main')).toContainText(`${hg} can't co-sign this one. Your Plan carries on.`);
    await clean(man);
    await man.getByRole('link', { name: 'Pick someone else' }).click();
    await expect(man.locator('main[data-screen-code="N116"]')).toContainText('To ask a brother, you need to be in a crew with him.');
    await expect(man.getByRole('radio')).toHaveCount(0);

    // he takes the goal back: the grootman's page is gone, and says so
    await man.goto(`/better-man/plans/cosign/answer?plan=${p1}`);
    await man.getByRole('button', { name: 'Take it back' }).click();
    await expect(man).toHaveURL(new RegExp(`/better-man/plans/${p1}$`));
    expect((await groot.goto(url))?.status()).toBe(404);
  } finally {
    await db.end();
    for (const c of ctxs) await c.close();
  }
});

test('signed out: the requests page asks him to sign in, and brings him back', async ({ page }) => {
  await page.goto('/grootman/requests');
  await expect(page).toHaveURL(/\/signin\?next=%2Fgrootman%2Frequests/);
});
