import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/**
 * F96 — A25 My grootman is real for a signed-in man: his own grootman from the server, or plainly none. Never the
 * design's sample mentor. The operator's terms show on the screen: not a counsellor, help one press away.
 */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const join = (p: Page, h: string) => p.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h);
const SCREEN = '[data-screen-label="A25 My grootman"]';

test('signed out: the design\'s sample mentor, labelled as demo data', async ({ page }) => {
  await page.goto('/?screen=bigbro');
  await expect(page.locator(`${SCREEN}[data-grootman="demo"]`)).toContainText('James');
  await expect(page.locator('.demo-chip')).toBeVisible();
  await expect(page.locator('.status-tag')).toHaveCount(0);
  await expect(page.locator(`${SCREEN} [data-sample]`)).toContainText('James is not a real man.');
  await clean(page);
});

test('F154: his sign-in ends while the app is open: the sample still says it is a sample', async ({ page, context }) => {
  await page.goto('/help'); expect(await join(page, `gs_${randomBytes(4).toString('hex')}`)).toBe(200);
  await page.goto('/?screen=profile');
  await expect(page.locator('[data-action="goBigBro"]')).toBeVisible();
  await expect(page.locator('.demo-chip')).toHaveCount(0); // the app knows he is signed in
  await context.clearCookies();
  await page.locator('[data-action="goBigBro"]').click();
  await expect(page.locator(SCREEN)).toHaveAttribute('data-grootman', 'demo');
  await expect(page.locator(`${SCREEN} [data-sample]`)).toContainText('James is not a real man.');
});

test('signed in: no grootman is said plainly; a real one shows with the day, what he sees, a way to message him and help', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(180_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await db.connect();
  const tag = randomBytes(4).toString('hex'), me = `gm_${tag}`, him = `gg_${tag}`;
  const other = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block' });
  try {
    const o = await other.newPage();
    await o.goto('/help'); expect(await join(o, him)).toBe(200);
    await page.goto('/help'); expect(await join(page, me)).toBe(200);

    // none: said plainly, no sample mentor, no demo label, help one press away
    await page.goto('/?screen=bigbro');
    const a25 = page.locator(SCREEN);
    await expect(a25).toHaveAttribute('data-grootman', 'none');
    await expect(a25.getByRole('heading', { name: 'No grootman yet' })).toBeVisible();
    await expect(a25).toContainText('You can ask for one. A person on the team looks for him, never a computer.');
    await expect(a25).not.toContainText(/James|Soweto|Thursday/);
    await expect(page.locator('.demo-chip')).toHaveCount(0);
    await expect(page.locator('.status-tag')).toHaveCount(0);
    await expect(a25.getByRole('button', { name: 'Get help now' })).toHaveAttribute('form', 'help-now');
    await clean(page);

    // the server can't be reached: said, nothing invented, and Try again works
    await page.route('**/api/cosign', (r) => r.abort());
    await page.reload();
    await expect(a25).toHaveAttribute('data-grootman', 'error');
    await expect(a25.getByRole('alert')).toContainText("We couldn't check right now.");
    await expect(a25).not.toContainText('James');
    await clean(page);
    await page.unroute('**/api/cosign');
    await a25.getByRole('button', { name: 'Try again' }).click();
    await expect(a25).toHaveAttribute('data-grootman', 'none');

    // paired (a synthetic pairing: who mentors whom is set outside the app)
    await db.query(
      `INSERT INTO operational.mentorship (member_id, grootman_id, created) SELECT m.id, g.id, '2026-06-03T10:00:00Z' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [me, him]);
    await page.reload();
    await expect(a25).toHaveAttribute('data-grootman', 'has');
    await expect(a25.getByRole('heading', { name: `@${him}` })).toBeVisible();
    await expect(a25).toContainText('Your grootman since 3 June 2026');
    await expect(a25.locator('[data-shared]')).toHaveText('Nothing yet. He sees a goal only when you share it.');
    await expect(a25).toContainText('He is not a counsellor.');
    await expect(a25).toContainText('He does not handle a crisis alone.');
    await expect(a25).not.toContainText(/James|Soweto/);
    await clean(page);

    // he shares a goal the real way; the screen counts it, and the co-sign when it comes
    expect(await page.evaluate(async () => (await fetch('/goals?/share', { method: 'POST', body: new URLSearchParams({ title: 'Synthetic goal: walk each morning', step: 'If it is 6am, then I walk', days: '3', consented: 'on' }) })).status)).toBe(200);
    await page.reload();
    await expect(a25.locator('[data-shared]')).toHaveText('1 goal you shared. He has co-signed 0.');
    await db.query(`UPDATE operational.goal_shares SET cosigned_at = now() WHERE member_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [me]);
    await page.reload();
    await expect(a25.locator('[data-shared]')).toHaveText('1 goal you shared. He has co-signed 1.');

    // his inbox is not earned yet: no Message button that would only refuse him; the screen says why and where to look
    await expect(a25.getByRole('link', { name: `Message @${him}` })).toHaveCount(0);
    await expect(a25).toContainText('You can message him once your inbox opens.');
    await expect(a25.locator('[data-inbox-closed]')).toHaveAttribute('href', '/messages');
    await clean(page);
    // two posts in a Fireside open it (the earned rule, unchanged); then Message him goes to the real page, with no asking first
    for (const body of ['Synthetic post one', 'Synthetic post two']) expect(await page.evaluate(async (b) => (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body: b }) })).status, body)).toBe(200);
    await page.reload();
    await expect(a25.getByRole('link', { name: 'Goals you share' })).toHaveAttribute('href', '/cosign');
    await Promise.all([page.waitForURL(/\/messages\//), a25.getByRole('link', { name: `Message @${him}` }).click()]);
    await expect(page.locator('main')).toContainText(him);

    // the other man has no grootman of his own: the pairing is one way
    await o.goto('/?screen=bigbro');
    await expect(o.locator(SCREEN)).toHaveAttribute('data-grootman', 'none');

    // F154: a goal an earlier grootman has is not counted as one this grootman can see
    await db.query(`UPDATE operational.mentorship SET status = 'ended' WHERE member_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [me]);
    const third = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block' })).newPage();
    await third.goto('/help'); expect(await join(third, `gt_${tag}`)).toBe(200); await third.context().close();
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id) SELECT m.id, g.id FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [me, `gt_${tag}`]);
    await page.goto('/?screen=bigbro');
    await expect(a25.getByRole('heading', { name: `@gt_${tag}` })).toBeVisible();
    await expect(a25.locator('[data-shared]')).toHaveText('Nothing yet. He sees a goal only when you share it.');

    // ended: he shows no more
    await db.query(`UPDATE operational.mentorship SET status = 'ended' WHERE member_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [me]);
    await page.goto('/?screen=bigbro');
    await expect(page.locator(SCREEN)).toHaveAttribute('data-grootman', 'none');

    // from his profile: the row no longer says "Not set up yet", and opens this screen
    await page.goto('/?screen=profile');
    await expect(page.locator('[data-action="goBigBro"]')).not.toContainText(/Not set up yet|James/);
    await page.locator('[data-action="goBigBro"]').click();
    await expect(page.locator(SCREEN)).toHaveAttribute('data-grootman', 'none');
  } finally { await other.close(); await db.end(); }
});
