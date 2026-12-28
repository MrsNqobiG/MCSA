import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import fs from 'node:fs';
import { awardNamesAlone } from './made-up';
import { signInAsDemoModerator } from './targets';
import { onOneDay, saNow } from './sa-midnight';

/**
 * F8 through the real screens (N90, MJ-34, MJ-35, MJ-20). The crews are set up as rows; everything a man does is done on the page
 * and checked again after a reload. The huddle's day and time are set to now, so it is really on.
 */
test.use({ viewport: { width: 320, height: 640 } });
const rnd = () => Math.random().toString(36).slice(2, 9);
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const signup = async (page: Page, handle: string) => {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
};
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
async function openCrew(db: pg.Client, handles: string[], over: { language?: string } = {}) {
  const id = 'k-' + Array.from({ length: 10 }, () => Math.floor(Math.random() * 16).toString(16)).join(''), name = 'Crew ' + rnd();
  // the hour it runs in may not cross midnight, or it would become next week's
  const sa = saNow(), minute = Math.max(0, sa.getUTCHours() * 60 + sa.getUTCMinutes() - 5);
  const mod = (await db.query(`SELECT id FROM operational.accounts WHERE handle = 'Mod_demo'`)).rows[0].id;
  await db.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, code, status, held_by, charter_version, huddle_weekday, huddle_minute) VALUES ($1, $2, 'skills', $3, 'Sunday afternoons (16:00)', $4, 'open', $5, 'v0', $6, $7)`,
    [id, name, over.language ?? 'isiZulu', Array.from({ length: 8 }, () => CODE[Math.floor(Math.random() * CODE.length)]).join(''), mod, sa.getUTCDay(), minute]);
  await db.query(`INSERT INTO operational.rooms (id, name, description, minors, sensitive, tier, held_by) VALUES ($1, $2, 'A crew', false, true, 'crew', $3)`, [id, name, mod]);
  for (const h of handles) {
    await db.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) SELECT $1, id, 'v0' FROM operational.accounts WHERE handle = $2`, [id, h]);
    await db.query(`INSERT INTO operational.room_members (room_id, account_id) SELECT $1, id FROM operational.accounts WHERE handle = $2`, [id, h]);
  }
  return { id, name };
}

test.describe('with the database', () => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — these legs DID NOT RUN');
  let db: pg.Client;
  test.beforeAll(async () => { db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); });
  test.afterAll(async () => { await db?.end(); });

  test('F201: a grootman offers to be the backup on his page; the crew sees it, and he opens when the man whose turn it is can\'t', async ({ page: a, browser, baseURL }) => {
    await onOneDay(test, 120_000);
    const [m, g, w] = ['cm_' + rnd(), 'cg_' + rnd(), 'cw_' + rnd()], ctx = await browser.newContext({ baseURL, viewport: { width: 320, height: 640 } }), groot = await ctx.newPage();
    try {
      await signup(a, w); await a.context().clearCookies(); await signup(a, m); await signup(groot, g);
      await groot.goto('/grootman/crews'); await expect(groot.getByRole('status')).toContainText('This page is for grootmen');
      await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT x.id, y.id, 'e2e' FROM operational.accounts x, operational.accounts y WHERE x.handle = $1 AND y.handle = $2`, [w, g]);
      await groot.reload(); await expect(groot.getByRole('status')).toContainText('You are not in a crew yet');
      const crew = await openCrew(db, [m, g]);
      await groot.goto('/grootman'); await groot.getByRole('link', { name: 'Crews I guide' }).click();
      const row = groot.locator(`[data-crew="${crew.id}"]`);
      await expect(row).toContainText('This crew has no backup.');
      await row.getByRole('button', { name: `Be the backup: ${crew.name}` }).click();
      await expect(groot.getByText('You are the backup now. The crew can see it.')).toBeVisible();
      await groot.reload(); await expect(row).toContainText('You are the backup.');
      for (const theme of ['light', 'dark']) { await groot.evaluate((x) => document.documentElement.setAttribute('data-theme', x), theme); await clean(groot); }
      // F383: the huddle he stands by for is on his own home too
      await groot.goto('/grootman'); await expect(groot.getByRole('link', { name: `The huddle of ${crew.name} is on now` })).toHaveAttribute('href', `/crews/${crew.id}/huddle`); await expect(groot.getByRole('link', { name: 'Shoutouts: yours, and give one' })).toBeVisible(); await clean(groot); await groot.goto('/grootman/crews'); await expect(row).toBeVisible();
      // which of the two was given the turn before he offered is not the point here: start this week afresh
      await db.query('DELETE FROM operational.crew_huddles WHERE crew_id = $1', [crew.id]);
      await a.goto(`/crews/${crew.id}/huddle`);
      await expect(a.locator('[data-opener]')).toContainText('You open this one');
      await expect(a.locator('[data-backup]')).toContainText(`If you can't, ${g} opens it.`);
      await a.locator('[data-action="n90.pass"]').click();
      await expect(a.locator('[data-opener]')).toContainText(g); await clean(a);
      await row.getByRole('link', { name: `Open the huddle of ${crew.name}` }).click();
      await expect(groot.locator('[data-opener]')).toContainText('You open this one');
      await groot.goto('/grootman/crews'); await row.getByRole('button', { name: `Stop being the backup: ${crew.name}` }).click();
      await expect(groot.getByText('You are not the backup any more.')).toBeVisible();
      expect((await db.query('SELECT 1 FROM operational.crew_members WHERE crew_id = $1 AND backup_since IS NOT NULL', [crew.id])).rowCount).toBe(0);
    } finally { await ctx.close(); }
  });

  test('the huddle: the turn passes, both talk, the man who opens closes it, and it stays closed', async ({ page: a, browser, baseURL }) => {
    await onOneDay(test, 90_000);
    const b = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
    const ha = 'ha_' + rnd(), hb = 'hb_' + rnd();
    await signup(a, ha); await signup(b, hb);
    const crew = await openCrew(db, [ha, hb]);
    await a.goto('/crews/' + crew.id);
    await a.getByRole('link', { name: 'Go in' }).click();
    await expect(a.locator('main')).toHaveAttribute('data-huddle', 'live');
    await b.goto(`/crews/${crew.id}/huddle`);
    await expect(b.locator('[data-opener]')).toBeVisible();
    const aOpens = (await a.locator('[data-opener]').textContent())!.startsWith('You open');
    const [first, second, his] = aOpens ? [a, b, hb] : [b, a, ha];
    await clean(first);
    await expect(second.locator('[data-action="n90.close"]')).toHaveCount(0);
    await first.locator('[data-action="n90.pass"]').click();
    await expect(first.locator('[data-opener]')).toHaveText(his);
    await second.reload();
    await expect(second.locator('[data-opener]')).toContainText('You open this one');

    await second.locator('textarea[name="huddleMessage"]').fill('Evening, from ' + his);
    await second.getByRole('button', { name: 'Send to the huddle' }).click();
    await expect(second.locator('.chat')).toContainText('Evening, from ' + his);
    await first.getByRole('button', { name: 'See new messages' }).click();
    await expect(first.locator('.chat')).toContainText('Evening, from ' + his);

    await second.locator('[data-action="n90.close"]').click();
    await expect(second.locator('main')).toHaveAttribute('data-huddle', 'ended');
    await first.reload();
    await expect(first.locator('main')).toHaveAttribute('data-huddle', 'ended');
    await expect(first.locator('.chat')).toContainText('Evening, from ' + his);
    await first.getByRole('button', { name: 'Not really' }).click();
    await expect(first.locator('main').getByRole('link', { name: 'Help', exact: true })).toHaveAttribute('href', '/help');
    await clean(first);
    // both were there, and each has it in his own data only
    expect((await db.query('SELECT 1 FROM operational.crew_huddle_presence WHERE crew_id = $1', [crew.id])).rowCount).toBe(2);
    // next week's: the calendar file names nothing but MCSA
    await db.query('UPDATE operational.crews SET huddle_weekday = (huddle_weekday + 3) % 7 WHERE id = $1', [crew.id]);
    await first.reload();
    await expect(first.locator('main')).toHaveAttribute('data-huddle', 'upcoming');
    const [file] = await Promise.all([first.waitForEvent('download'), first.locator('[data-action="n90.calendar"]').click()]);
    const ics = await (await import('node:fs/promises')).readFile((await file.path())!, 'utf8');
    expect(ics).toContain('SUMMARY:MCSA appointment');
    expect(ics).not.toContain(crew.name);
  });

  // F131 (the supervisor's review of PR 5): the chat's line is true for this man; the help offer stays when the huddle ends as he sends; leaving says what goes
  test('crew chat says who reads it for THIS man; the heavy-words offer stays in chat and when the huddle ends as he sends; leaving names what is deleted', async ({ page: a, context }) => {
    await onOneDay(test, 90_000);
    const HEAVY = `Synthetic test: ${JSON.parse(fs.readFileSync('config/lexicon.v2.json', 'utf8')).categories.distress.en[0]}`;
    const ha = 'hv_' + rnd();
    await signup(a, ha);
    const crew = await openCrew(db, [ha]);
    const consent = (granted: boolean) => a.evaluate(async (g) => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: g }) })).status, granted);
    expect(await consent(false)).toBe(200);
    await a.goto('/crews/' + crew.id);
    const chat = a.locator('form', { has: a.getByLabel('Message your crew') });
    await expect(chat).toContainText('Nobody at MCSA is alerted by what you write here');
    await expect(chat).not.toContainText('sound heavy');
    expect(await consent(true)).toBe(200);
    await a.reload();
    await expect(chat).toContainText('or if its words sound heavy');
    await expect(chat).not.toContainText('Nobody at MCSA is alerted');
    await a.getByLabel('Message your crew').fill(HEAVY);
    await expect(chat.locator('.heavy-offer a[href="/help"]')).toBeVisible();
    await chat.getByRole('button', { name: 'Send to crew' }).click();
    await expect(a.getByLabel('Message your crew')).toHaveValue('');
    await expect(chat.locator('.heavy-offer a[href="/help"]')).toBeVisible(); // sent: the offer stays

    await a.goto(`/crews/${crew.id}/huddle`);
    await expect(a.locator('main')).toHaveAttribute('data-huddle', 'live');
    await a.getByLabel('Say something').fill(HEAVY);
    const offer = a.locator('main .heavy-offer a[href="/help"]');
    await expect(offer).toBeVisible();
    const other = await context.newPage(); // the same man on a second tab closes it, so it ends as the first tab sends
    await other.goto(`/crews/${crew.id}/huddle`);
    await other.locator('[data-action="n90.close"]').click();
    await expect(other.locator('main')).toHaveAttribute('data-huddle', 'ended');
    await a.getByRole('button', { name: 'Send to the huddle' }).click();
    await expect(a.locator('main')).toHaveAttribute('data-huddle', 'ended');
    await expect(offer).toBeVisible(); // it used to vanish with the form
    await clean(a);

    await a.goto(`/crews/${crew.id}/leave`);
    await expect(a.locator('main')).toContainText('Your crew awards, your ticks on the crew goal and your huddle days in this crew are deleted.');
  });

  test('he comes early: the page opens the huddle by itself, and his presence is sent', async ({ page }) => {
    await onOneDay(test, 120_000);
    const h = 'he_' + rnd();
    await signup(page, h);
    const crew = await openCrew(db, [h]);
    await page.clock.install();
    const startsAt = (at: Date) => db.query('UPDATE operational.crews SET huddle_weekday = $2, huddle_minute = $3 WHERE id = $1', [crew.id, at.getUTCDay(), at.getUTCHours() * 60 + at.getUTCMinutes()]);
    await startsAt(saNow(Date.now() + 120_000)); // just before midnight that is tomorrow
    await page.goto(`/crews/${crew.id}/huddle`);
    await expect(page.locator('main')).toHaveAttribute('data-huddle', 'upcoming');
    await startsAt(saNow()); // the server's clock can't be moved, so its start is: this minute, today
    const here = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/huddle'));
    await page.clock.fastForward(125_000);
    await expect(page.locator('main')).toHaveAttribute('data-huddle', 'live');
    expect((await here).postDataJSON()).toEqual({ act: 'here' });
  });

  test('awards: a moderator reads the names, each man opts in, suggests in private, and next month everyone has one', async ({ page: a, browser, baseURL }) => {
    test.setTimeout(90_000);
    test.skip(!process.env.SEED_MOD_PASSPHRASE, 'no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
    const b = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage();
    const ha = 'aa_' + rnd(), hb = 'ab_' + rnd();
    await signup(a, ha); await signup(b, hb);
    const more = [0, 1, 2].map(() => 'ac_' + rnd());
    for (const h of more) { const p = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage(); await signup(p, h); }
    const crew = await openCrew(db, [ha, hb, ...more]);
    await db.query(`UPDATE operational.crew_members SET awards_since = now() WHERE crew_id = $1 AND account_id IN (SELECT id FROM operational.accounts WHERE handle = ANY($2))`, [crew.id, more.slice(0, 2)]);
    const done = await awardNamesAlone(); // F406
    await db.query('DELETE FROM operational.crew_award_names');
    // F121: his yes is saved before anyone looks again. On a slow machine the other man's reload came first, saw three men and no link.
    const turnOn = async (p: Page) => { await p.goto(`/crews/${crew.id}/awards`); const kept = p.waitForResponse((r) => r.request().method() !== 'GET' && r.url().includes(`/crews/${crew.id}/awards`)); await p.getByRole('switch', { name: 'Take part in awards' }).click(); expect((await kept).ok()).toBe(true); };
    await turnOn(a);
    await expect(a.locator('main')).toContainText('Awards have not started yet.');
    const mod = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage();
    expect(await signInAsDemoModerator(mod)).toBe(true);
    await mod.goto('/moderate?why=e2e');
    for (let i = 0; i < 3; i++) { await mod.locator('.award-name', { hasText: 'Not read yet' }).first().getByRole('button', { name: /^Use it:/ }).click(); await expect(mod.locator('.award-name', { hasText: 'In use' })).toHaveCount(i + 1); }
    await a.reload();
    await expect(a.locator('main')).toContainText('at least 4 men take part');
    await turnOn(b);
    await a.reload();
    await clean(a);
    await a.getByRole('link', { name: /^Suggest awards for/ }).click();
    const pick = a.locator('fieldset', { hasText: hb }).getByRole('button').nth(1);
    const name = (await pick.textContent())!;
    await pick.click();
    await clean(a);
    await a.locator('[data-action="mj35.send"]').click();
    await expect(a.locator('main')).toHaveAttribute('data-state', 'sent');
    await a.reload();
    await expect(a.locator('fieldset', { hasText: hb }).getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
    // a month passes
    await db.query(`UPDATE operational.crew_award_picks SET month = (month - interval '1 month')::date WHERE crew_id = $1`, [crew.id]);
    await db.query(`UPDATE operational.crew_members SET awards_since = awards_since - interval '2 months' WHERE crew_id = $1`, [crew.id]);
    await db.query('DELETE FROM operational.crew_awards WHERE crew_id = $1', [crew.id]);
    await b.goto(`/crews/${crew.id}/awards`);
    await expect(b.locator('[data-award="me"]')).toContainText(name);
    await expect(b.locator('[data-award]')).toHaveCount(4);
    await expect(b.locator('main')).not.toContainText('suggested by');
    // BM-26: and in his own profile, for him alone; sharing takes his tap and never names the crew
    await b.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { (window as unknown as { shared: string }).shared = t; } } }); });
    await b.goto('/?screen=profile'); await b.locator('a[href="/profile/awards"]').click();
    const mine = b.locator('main[data-screen-code="BM-26"]');
    await expect(mine.locator('li')).toHaveCount(1); await expect(mine.locator('li')).toContainText(name); await clean(b);
    await mine.getByRole('button', { name: 'Share ' + name }).click(); await expect(mine.getByRole('status')).toHaveText('Copied. Paste it where you want it.');
    expect(await b.evaluate(() => (window as unknown as { shared: string }).shared)).toBe(`My crew gave me this: "${name}". Men's Conference SA`);
    await b.route('**/api/me/awards', (r) => r.fulfill({ status: 500, body: '{}' }));
    await b.reload();
    await expect(mine).toHaveAttribute('data-state', 'error'); await expect(mine.getByRole('heading', { level: 1 })).toBeVisible();
    await b.unroute('**/api/me/awards'); await mine.getByRole('button', { name: 'Try again' }).click(); await expect(mine.locator('li')).toHaveCount(1);
    const out = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage(); // nobody signed in, then a man with no crew
    await out.goto('/profile/awards'); await expect(out.locator('main')).toHaveAttribute('data-state', 'signed_out'); await clean(out);
    await signup(out, 'ad_' + rnd()); await out.goto('/profile/awards'); await expect(out.locator('main')).toContainText('No awards to show.'); await clean(out);
    await b.goto(`/crews/${crew.id}/awards`);
    await b.getByRole('button', { name: `Say something about ${ha}'s award` }).click();
    await b.locator('input[name="awardComment"]').fill('Synthetic. I want to die.'); // F165
    await expect(b.getByRole('complementary', { name: 'Help is available' }).getByRole('link')).toHaveAttribute('href', '/help');
    await b.locator('input[name="awardComment"]').fill('Well earned');
    await expect(b.getByRole('complementary', { name: 'Help is available' })).toHaveCount(0);
    await clean(b);
    await b.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(b.getByText('Sent to your crew chat.')).toBeVisible();
    await a.goto('/crews/' + crew.id);
    await expect(a.locator('.chat')).toContainText(`To ${ha}: Well earned`); await done();
  });

  test('merge: a small crew is offered another; stay keeps him, yes moves only him', async ({ page: a, browser, baseURL }) => {
    test.setTimeout(60_000);
    const b = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage();
    const names = ['ma_', 'mb_', 'mc_'].map((p) => p + rnd());
    await signup(a, names[0]); await signup(b, names[1]);
    const c = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage(); await signup(c, names[2]);
    await db.query(`UPDATE operational.crews SET status = 'closed' WHERE theme = 'skills' AND language = 'Setswana'`);
    const big = await openCrew(db, [names[1], names[2]], { language: 'Setswana' }), small = await openCrew(db, [names[0]], { language: 'Setswana' });
    await a.goto('/crews/' + small.id);
    await a.getByRole('link', { name: 'See the other crew' }).click();
    await expect(a.locator('main')).toContainText(big.name);
    await clean(a);
    await a.locator('[data-action="mj20.stay"]').click();
    await expect(a.locator('main')).toHaveAttribute('data-state', 'stayed');
    await a.goto('/crews/' + small.id);
    await expect(a.locator('main')).toHaveAttribute('data-state', 'ok');
    await expect(a.getByRole('link', { name: 'See the other crew' })).toHaveCount(0);
    await db.query('UPDATE operational.crew_members SET stay_until = NULL WHERE crew_id = $1', [small.id]);
    await a.goto(`/crews/${small.id}/merge`);
    await a.locator('[data-action="mj20.join"]').click();
    await expect(a).toHaveURL(new RegExp(big.id + '$'));
    await expect(a.locator('.men')).toContainText(names[1]);
    await a.goto('/crews/' + small.id);
    await expect(a.locator('main')).toHaveAttribute('data-state', 'not_found');
  });
});

// F78: on CI's Safari a tap on a link under "My awards" did nothing, twice. The links sat under the "loading" line and jumped
// down as the list arrived, so the tap landed on plain text. They are now drawn only once the list has been read.
test('F78: My awards draws the links under the list only once the list has loaded, so they never move under his finger', async ({ page }) => {
  let show!: () => void; const loading = new Promise<void>((r) => { show = r; });
  await page.route('**/api/me/awards', async (route) => { await loading; await route.continue(); });
  await page.goto('/profile/awards');
  const main = page.locator('main[data-screen-code="BM-26"]');
  await expect(main).toHaveAttribute('data-state', 'loading');
  await page.waitForLoadState('load');
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(main.getByRole('link', { name: 'My milestones' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'I need help now' })).toBeVisible(); // help never waits for the list
  show();
  await expect(main).not.toHaveAttribute('data-state', 'loading');
  await expect(main.getByRole('link', { name: 'My milestones' })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Back to my profile' })).toBeVisible();
});
