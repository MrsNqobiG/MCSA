import { test, expect } from '@playwright/test';
import pg from 'pg';
import { letters } from './made-up';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert, submitForm } from './targets';

/** F519 — when a staff form is refused, the words typed in it are still there, in the form they came from. Made-up people and rows. */
test('a paper that is too long stays whole, and the reason to call off a talk stays', async ({ page }) => {
  test.setTimeout(120_000); const who = await signInAsSyntheticExpert(page); test.skip(!who || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/expert/lessons/from-paper'); const paper = page.locator('[name="paper"]'), long = '1. How fathers listen\n' + 'fathers wait and answer\n'.repeat(8400) + 'the last line'; expect(long.length).toBeGreaterThan(200_000);
  await paper.evaluate((e, v) => { (e as HTMLTextAreaElement).value = v; }, long); await submitForm(page, page.getByRole('button', { name: 'Find the headings' })); await expect(page.getByRole('alert')).toContainText('Take a part out'); expect(await paper.inputValue() === long, 'the whole paper is still in the box').toBe(true);
  // the box itself lets a long paste in whole: the browser cuts one short without a word when there is a maxlength
  await expect(paper).not.toHaveAttribute('maxlength', /./); await paper.fill(long.slice(0, 5000)); await submitForm(page, page.getByRole('button', { name: 'Find the headings' })); await expect(page.locator('[name="body"]')).toHaveValue('How fathers listen');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), title = 'Zz talk ' + letters(); await db.connect(); let id = '';
  try {
    id = (await db.query(`INSERT INTO operational.pro_talks (author_id, title, about, starts_at, minutes, kind, words_plan, questions, may_record, status) SELECT id, $2, 'Something to talk about', now() + interval '3 days', 45, 'audio', 'A written copy', true, false, 'scheduled' FROM operational.accounts WHERE handle = $1 RETURNING id`, [who, title])).rows[0].id;
    await page.goto('/expert/talks'); await page.locator('details', { hasText: title }).locator('summary').click(); const why = page.locator('details', { hasText: title }).locator('[name="why"]');
    await why.fill('ab '); await submitForm(page, page.getByRole('button', { name: 'Call off ' + title })); await expect(page.getByRole('alert')).toBeVisible(); await expect(why).toBeVisible(); await expect(why).toHaveValue('ab ');
  } finally { if (id) await db.query('DELETE FROM operational.pro_talks WHERE id = $1', [id]); await db.end(); }
});
test('the reason to end a role and to call off an event stays', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), who = await signInAsSyntheticExpert(await c.newPage()); await c.close(); test.skip(!who || !(await signInAsSyntheticAdmin(page)) || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/admin/access'); const save = page.getByRole('button', { name: `Save this for ${who}` }), role = page.locator('form', { has: save });
  await page.locator('summary', { hasText: `Stop or end the role of ${who}` }).click(); await role.getByRole('radio').first().check(); await role.locator('[name="reason"]').fill('synthetic: he asked us to');
  await role.locator('[name="was"]').evaluate((e) => { (e as HTMLInputElement).value = 'moderator'; }); // as if somebody changed the role since this page was opened
  await submitForm(page, save); await expect(page.getByRole('alert')).toContainText('role changed since'); await expect(role.locator('[name="reason"]')).toBeVisible(); await expect(role.locator('[name="reason"]')).toHaveValue('synthetic: he asked us to');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), title = 'Zz braai ' + letters(); await db.connect();
  try {
    await db.query(`INSERT INTO operational.events (kind, title, about, host, province, place, starts_at, ends_at, code) VALUES ('braai', $1, 'A made-up braai', 'MCSA', 'Gauteng', 'A park', now() + interval '1 hour', now() + interval '3 hours', 'ABCDEF')`, [title]);
    await page.goto('/admin/events'); const off = page.getByRole('button', { name: 'Call off ' + title }), form = page.locator('details', { hasText: title }); await form.locator('summary').click(); await form.locator('[name="reason"]').fill('no');
    await submitForm(page, off); await expect(page.getByRole('alert')).toContainText('3 to 200 letters'); await expect(form.locator('[name="reason"]')).toBeVisible(); await expect(form.locator('[name="reason"]')).toHaveValue('no');
  } finally { await db.query('DELETE FROM operational.events WHERE title = $1', [title]); await db.end(); }
});
