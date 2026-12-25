import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';

/** PF-07, his sponsor on My pros and bookings: what they offer, from his saved code (synthetic sponsor, set straight in the database). */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const join = (p: Page, h: string) => p.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h);

test('signed out: no free-sessions part, and the sponsor is not asked about', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/api/sponsor-code')) asked.push(r.url()); });
  await page.goto('/profile/pros');
  await expect(page.locator('main[data-state="signed_out"]')).toBeVisible();
  await expect(page.locator('[data-cover]')).toHaveCount(0);
  expect(asked).toEqual([]);
});

test('no code: he is shown where to add one; with a sponsor: only what they offer, whatever he booked himself; a broken answer and no answer are each said as they are', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await db.connect();
  const tag = randomBytes(4).toString('hex'), handle = `fs_${tag}`, name = `Synthetic Works ${tag}`;
  try {
    await page.goto('/help'); expect(await join(page, handle)).toBe(200);
    await page.goto('/profile/pros');
    const part = page.locator('[data-cover]');
    await expect(part).toHaveAttribute('data-cover', 'none');
    await expect(part).toContainText('No sponsor code saved.');
    await expect(part.getByRole('link', { name: 'Add a sponsor code' })).toHaveAttribute('href', '/settings/sponsor-code');
    await clean(page);

    const me = (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id as string;
    const sponsor = (await db.query('INSERT INTO operational.sponsors (name, sessions_per_year, sessions_left) VALUES ($1, 6, 40) RETURNING id', [name])).rows[0].id as string;
    await db.query('INSERT INTO operational.sponsor_members (account_id, sponsor_id) VALUES ($1, $2)', [me, sponsor]);
    await page.reload();
    const offers = async () => {
      await expect(part).toHaveAttribute('data-cover', 'on');
      await expect(part).toContainText(`Your code from ${name} is on. They offer 6 sessions a year for each man.`);
      await expect(part).toContainText("You can't use them for a booking on MCSA yet. A booking you make now is not paid for by your sponsor.");
      await expect(part).not.toContainText(/free sessions left|of 6|used|covers/);
      await expect(part.getByRole('link', { name: 'See free services near you' })).toHaveAttribute('href', '/directory');
      await clean(page);
    };
    await offers();
    // F136: his own bookings, and the admins' count of what is left, change nothing here: no booking records that a sponsor paid
    await db.query("INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status) SELECT $1, $1, 'Call', 'Mon', '10:00', 'confirmed' FROM generate_series(1, 6)", [me]);
    await db.query('UPDATE operational.sponsors SET sessions_left = 0 WHERE id = $1', [sponsor]);
    await page.reload();
    await offers();
    await db.query('DELETE FROM operational.bookings WHERE member_account_id = $1', [me]);

    // an answer that is not his sponsor and not "none" is never read as "no code saved"
    await page.route('**/api/sponsor-code', (r) => r.fulfill({ json: { ok: true } }));
    await page.reload();
    await expect(part).toHaveAttribute('data-cover', 'error');
    // not a member's account, or a session that ended in between: no part at all, and no "try again" that cannot work
    for (const status of [403, 401]) {
      await page.unroute('**/api/sponsor-code');
      await page.route('**/api/sponsor-code', (r) => r.fulfill({ status, json: { ok: false } }));
      await page.reload();
      await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
      await expect(page.getByRole('link', { name: 'Back to my profile' })).toBeVisible();
      await expect(part).toHaveCount(0);
    }
    await page.unroute('**/api/sponsor-code');

    // no answer about the sponsor: said, his bookings still load, and Try again gets it
    await page.route('**/api/sponsor-code', (r) => r.abort());
    await page.reload();
    await expect(part).toHaveAttribute('data-cover', 'error');
    await expect(part).toContainText("Couldn't get your sponsor just now. Your bookings above are not affected.");
    await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
    await clean(page);
    await page.unroute('**/api/sponsor-code');
    await part.getByRole('button', { name: 'Try again' }).focus();
    await page.keyboard.press('Enter');
    await expect(part).toHaveAttribute('data-cover', 'on');
  } finally {
    await db.query('DELETE FROM operational.sponsors WHERE name = $1', [name]);
    await db.end();
  }
});
