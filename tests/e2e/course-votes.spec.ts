import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticAdmin } from './targets';

/** F55 through the real screens (BM-26 → BM-27 → BM-28, and the admin's desk): nothing running, opened, voted, changed, closed, named. */
test.use({ viewport: { width: 320, height: 640 } });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const join = (p: Page, h: string) => p.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h);
const A = 'Facing money pressure without hiding', B = 'Showing up as a present father';

test('signed out: both pages ask him to sign in, help first; the desk and the vote are closed to him', async ({ page }) => {
  await page.goto('/profile/awards/vote');
  await expect(page.locator('main[data-state="signed_out"]')).toBeVisible();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
  await clean(page);
  expect((await page.goto('/admin/awards'))?.status()).toBe(403);
  await page.goto('/help');
  expect(await page.evaluate(async () => (await fetch('/api/awards/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ periodId: crypto.randomUUID(), courseId: 'x' }) })).status)).toBe(401);
});

test('an admin opens the vote; he votes, changes it, and after the close sees the course named, never a count', async ({ page: a, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await db.connect();
  const tag = randomBytes(4).toString('hex');
  try {
    await db.query('DELETE FROM operational.award_periods');
    const b = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
    for (const [p, h] of [[a, `va_${tag}`], [b, `vb_${tag}`]] as const) { await p.goto('/help'); expect(await join(p, h)).toBe(200); }

    await a.goto('/profile/awards');
    await a.getByRole('link', { name: 'Course awards: vote and results' }).click();
    await expect(a.locator('main[data-screen-code="BM-28"]')).toContainText('No awards are running.');
    await expect(a.getByRole('button')).toHaveCount(0);
    await clean(a);
    expect((await a.goto('/admin/awards'))?.status()).toBe(403); // a member
    await a.goto('/help');
    expect(await a.evaluate(async () => (await fetch('/admin/awards?/open', { method: 'POST', headers: { accept: 'text/html' }, body: new URLSearchParams([['days', '7'], ['courses', 'money-pressure'], ['courses', 'fatherhood-steady']]) })).status)).toBe(403);
    expect((await db.query('SELECT 1 FROM operational.award_periods')).rowCount).toBe(0);

    const ad = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
    test.skip(!(await signInAsSyntheticAdmin(ad)), 'NO ADMIN — this test DID NOT RUN');
    await ad.goto('/admin/awards');
    await clean(ad);
    await ad.getByLabel(A).check();
    await ad.getByLabel('How many days it stays open (1 to 60)').fill('7');
    await ad.getByRole('button', { name: 'Open voting' }).click();
    await expect(ad.getByRole('alert')).toContainText('Pick at least two courses');
    await ad.getByLabel(A).check(); await ad.getByLabel(B).check();
    await ad.getByLabel('How many days it stays open (1 to 60)').fill('7');
    await ad.getByRole('button', { name: 'Open voting' }).click();
    await expect(ad.locator('#desk-said')).toHaveText('Voting is open.');
    await expect(ad.locator('#desk-said')).toBeFocused();
    await expect(ad.locator('main')).toContainText('Fewer than 5 men have voted so far.');
    await ad.goto('/help');
    expect(await ad.evaluate(async () => (await fetch('/api/awards/vote')).status)).toBe(403); // members only: an admin can't vote
    expect(await ad.evaluate(async () => (await fetch('/api/awards/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ periodId: crypto.randomUUID(), courseId: 'money-pressure' }) })).status)).toBe(403);

    await a.goto('/profile/awards/vote');
    await expect(a.locator('main[data-screen-code="BM-27"]')).toBeVisible();
    await expect(a.getByRole('radio')).toHaveCount(2);
    expect(await a.getByRole('radio').evaluateAll((els) => els.map((e) => e.parentElement!.textContent!.trim()))).toEqual([A, B]); // alphabetical
    await clean(a);
    await a.getByRole('button', { name: 'Vote', exact: true }).click();
    await expect(a.locator('#bm-said')).toHaveText('Pick a course first.');
    await expect(a.locator('#bm-said')).toBeFocused();
    await a.getByLabel(A).check();
    await a.getByRole('button', { name: 'Vote', exact: true }).click();
    await expect(a.locator('main[data-screen-code="BM-28"] #bm28-said')).toHaveText(`Vote saved. You voted for ${A}.`);
    await expect(a.locator('#bm28-said')).toBeFocused();
    await clean(a);
    const mine = () => db.query('SELECT v.course_id FROM operational.course_votes v JOIN operational.accounts x ON x.id = v.account_id WHERE x.handle = $1', [`va_${tag}`]);
    expect((await mine()).rows).toEqual([{ course_id: 'money-pressure' }]);

    await a.reload();
    await expect(a.locator('#bm28-said')).toHaveText(`Your vote is saved. You voted for ${A}.`); // read back from the server
    await a.getByRole('button', { name: 'Change my vote' }).click();
    await expect(a.locator('#bm-h')).toBeFocused();
    await expect(a.getByLabel(A)).toBeChecked();
    await a.getByLabel(B).check();
    await a.getByRole('button', { name: 'Keep my vote' }).click();
    await expect(a.locator('#bm28-said')).toContainText(`You voted for ${A}.`);
    await a.getByRole('button', { name: 'Change my vote' }).click();
    await expect(a.getByLabel(A)).toBeChecked(); // the pick he dropped is not carried over
    await a.getByLabel(B).check();
    await a.getByRole('button', { name: 'Change my vote' }).click();
    await expect(a.locator('#bm28-said')).toHaveText(`Vote saved. You voted for ${B}.`);
    expect((await mine()).rows).toEqual([{ course_id: 'fatherhood-steady' }]); // changed, not added

    // F154: he takes it back, and votes again
    await expect(a.locator('main [data-demo]')).toContainText('No expert has written or checked them yet.');
    await a.route('**/api/awards/vote', (r) => (r.request().method() === 'DELETE' ? r.abort() : r.continue()));
    await a.getByRole('button', { name: 'Take my vote back' }).click();
    await expect(a.locator('#bm-said')).toHaveText("MCSA didn't answer, so we can't say if your vote was taken back. Try again when you have signal.");
    await a.unroute('**/api/awards/vote');
    await a.getByRole('button', { name: 'Take my vote back' }).click();
    await expect(a.locator('main[data-screen-code="BM-27"] #bm-said')).toHaveText('Your vote is taken back. You can vote again until voting closes.');
    await expect(a.locator('#bm-said')).toBeFocused();
    await expect(a.getByRole('radio', { checked: true })).toHaveCount(0);
    await clean(a);
    expect((await mine()).rows).toEqual([]);
    await a.getByLabel(B).check();
    await a.getByRole('button', { name: 'Vote', exact: true }).click();
    await expect(a.locator('#bm28-said')).toHaveText(`Vote saved. You voted for ${B}.`);

    await b.goto('/profile/awards/vote');
    await expect(b.getByRole('radio')).toHaveCount(2);
    await expect(b.getByRole('radio', { checked: true })).toHaveCount(0); // nothing of what the other man picked
    await expect(b.locator('main')).not.toContainText(/\d+ (men|man|votes?)/); // and no count

    // a vote that can't be sent says so and keeps his pick
    await b.getByLabel(B).check();
    await b.route('**/api/awards/vote', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
    await b.getByRole('button', { name: 'Vote', exact: true }).click();
    await expect(b.locator('#bm-said')).toContainText("MCSA didn't answer, so we can't say if your vote was saved.");
    await expect(b.getByLabel(B)).toBeChecked();
    await b.unroute('**/api/awards/vote');
    await b.getByRole('button', { name: 'Vote', exact: true }).click();
    await expect(b.locator('#bm28-said')).toContainText('Vote saved.');

    // what the API gives a man: his own pick and the courses in A to Z order even with B ahead; no count under any name
    const body = await a.evaluate(async () => (await (await fetch('/api/awards/vote')).json()).now);
    expect(Object.keys(body).sort()).toEqual(['closesAt', 'courses', 'mine', 'periodId', 'state']);
    expect(body.courses.map((c: { title: string }) => c.title)).toEqual([A, B]);

    // two voters: closing names no course, to the desk or to the men, or each would know the other's vote
    await ad.goto('/admin/awards');
    await expect(ad.locator('main')).toContainText('Fewer than 5 men have voted so far.');
    const x = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage();
    await x.goto('/help');
    for (const [i, course] of ['fatherhood-steady', 'fatherhood-steady', 'money-pressure'].entries()) {
      await x.context().clearCookies();
      expect(await join(x, `vx${i}_${tag}`)).toBe(200);
      expect(await x.evaluate(async (c) => { const now = (await (await fetch('/api/awards/vote')).json()).now; return (await fetch('/api/awards/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ periodId: now.periodId, courseId: c }) })).status; }, course)).toBe(200);
    }
    await ad.reload();
    await expect(ad.locator('main')).toContainText('5 men have voted.');
    await ad.getByRole('button', { name: 'Close voting now' }).click();
    await expect(ad.locator('#desk-said')).toHaveText('Voting is closed.');
    await expect(ad.locator('main')).toContainText(`5 men voted. Most votes: ${B}.`);
    await clean(ad);

    // he had the form open when it closed: he is told his vote was not saved
    await b.getByRole('button', { name: 'Change my vote' }).click();
    await b.getByLabel(A).check();
    await b.getByRole('button', { name: 'Change my vote' }).click();
    await expect(b.locator('#bm-said')).toHaveText('Voting changed while this page was open. Your vote was not saved.');
    await expect(b.locator('#bm-said')).toBeFocused();
    await expect(b.locator('main .name')).toHaveText(B);

    await a.goto('/profile/awards/vote');
    await expect(a.locator('main[data-screen-code="BM-28"] .name')).toHaveText(B);
    await expect(a.locator('main')).toContainText('Voting closed on');
    await expect(a.locator('main [data-demo]')).toBeVisible();
    await expect(a.locator('main')).not.toContainText(/\d (men|votes)/);
    await expect(a.getByRole('radio')).toHaveCount(0);
    await clean(a);
  } finally { await db.query('DELETE FROM operational.award_periods').catch(() => {}); await db.end(); }
});
