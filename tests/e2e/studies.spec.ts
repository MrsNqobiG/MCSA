import pg from 'pg';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, signInAsSyntheticAdmin, submitForm } from './targets';
import { letters } from './made-up';
import { LETTER } from '../helpers/made-up-letter';

/** F270 (RS-02, ST-10 to ST-13) — two admins open a study, a man joins it, and leaves it. Real screens at 320 px. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); // F354: a page that has only half arrived has nothing to measure
  await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`), page.url()).toEqual([]);
};
test('a study needs two admins; a man joins it by his own press, and leaving is one press more', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); await page.setViewportSize({ width: 320, height: 640 });
  const VP = { ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL, viewport: { width: 320, height: 640 } }, bc = await browser.newContext(VP), mc = await browser.newContext(VP), tag = letters(), title = `Synthetic sleep study ${tag}`, handle = `ste_${tag}`;
  try {
    const a = await signInAsSyntheticAdmin(page); test.skip(!a, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); const other = await bc.newPage(); expect(await signInAsSyntheticAdmin(other)).toBeTruthy();
    const write = async (name: string, kind: string) => {
      await page.goto('/admin/studies'); await page.getByLabel('Name men will see').fill(name); await page.getByRole('radio', { name: kind }).check(); await clean(page); await page.getByRole('button', { name: 'Start the draft' }).click();
      await page.getByLabel('The study in plain words').fill('We ask men how they sleep.'); await page.getByLabel('What would be collected').fill('Three questions a day for a week.'); await page.getByLabel('The ethics committee that approved it').fill('Synthetic ethics committee'); await page.getByLabel('Its reference').fill('SYNTHETIC-1'); await page.getByRole('button', { name: 'Save the draft' }).click();
      await expect(page.getByRole('status')).toContainText('Saved.'); await expect(page.locator('main')).toContainText('a different admin must open it'); await expect(page.getByRole('button', { name: 'Open it to men' })).toHaveCount(0); await clean(page);
      await page.getByRole('checkbox', { name: 'What men value, and why they leave' }).check(); await submitForm(page, page.getByRole('button', { name: 'Save the draft' }));
      await page.getByLabel(/^PDF, JPG or PNG/).setInputFiles({ name: 'letter.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a letter') }); await submitForm(page, page.getByRole('button', { name: 'Save the letter' })); await expect(page.getByRole('alert')).toContainText('That is not a PDF, JPG or PNG.');
      await page.getByLabel(/^PDF, JPG or PNG/).setInputFiles({ name: 'letter.pdf', mimeType: 'application/pdf', buffer: LETTER }); await submitForm(page, page.getByRole('button', { name: 'Save the letter' })); await expect(page.getByRole('status')).toContainText('The letter is saved.'); await clean(page); await other.goto(page.url().split('?')[0]); await other.getByLabel('How did you check the ethics approval?').fill('I read the letter.'); await submitForm(other, other.getByRole('button', { name: 'Open it to men' })); await expect(other.getByRole('alert')).toContainText('Open the ethics letter first');
      await Promise.all([other.waitForEvent('download'), other.getByRole('link', { name: 'Open the ethics letter' }).click()]); await other.getByLabel('How did you check the ethics approval?').fill('I read the letter.'); await clean(other); await other.getByRole('button', { name: 'Open it to men' }).click(); await expect(other.getByRole('status')).toContainText('It is open.'); await expect(other.locator('main')).toContainText('What men value, and why they leave'); await clean(other); return other.url().match(/studies\/([\w-]+)/)![1];
    };
    const id = await write(title, 'Questions over some time');
    const man = await mc.newPage(); await man.goto('/privacy/research'); await expect(man.locator('main')).toContainText('Sign in to see studies.'); await clean(man);
    expect((await mc.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).status()).toBe(200); expect((await mc.request.get('/admin/studies')).status()).toBe(403);
    await man.goto('/?screen=privacy'); await man.getByRole('link', { name: /^Research: your say/ }).click(); await clean(man); await man.getByRole('link', { name: title }).click(); await expect(man.locator('main')).toContainText('MCSA collects nothing for this study yet.'); await expect(man.locator('main')).toContainText('SYNTHETIC-1'); await clean(man);
    const [yes, no] = await Promise.all([man.getByRole('button', { name: 'Yes, I’ll join' }), man.getByRole('button', { name: 'No thanks' })].map((x) => x.evaluate((el) => { const c = getComputedStyle(el), r = el.getBoundingClientRect(); return [c.backgroundColor, c.color, Math.round(r.width), Math.round(r.height)]; }))); expect(no, 'the same weight').toEqual(yes);
    await man.waitForLoadState('networkidle'); await man.getByRole('button', { name: 'Yes, I’ll join' }).click(); await expect(man.getByText('You are in.')).toBeVisible(); await expect(man.getByRole('heading', { name: 'Studies you are in' })).toBeVisible(); await clean(man);
    await other.goto(`/admin/studies/${id}`); await expect(other.locator('main')).toContainText('Fewer than 10 men joined.'); expect(await other.content()).not.toContain(handle);
    await man.getByRole('link', { name: title }).click(); await expect(man.getByRole('heading', { name: 'Your receipt' })).toBeVisible(); await man.locator('summary').click(); await clean(man); await man.getByRole('button', { name: 'Yes, leave this study' }).click(); await expect(man.getByText('You have left.')).toBeVisible(); await expect(man.getByRole('link', { name: title })).toHaveCount(0);

    // an interview: one session, one yes
    const talk = `Synthetic group talk ${tag}`; await write(talk, 'Interviews or group talks'); const at = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 16); await other.getByLabel(/^Day and time/).fill(at); await other.getByLabel('How it is held').fill('Online, ninety minutes'); await other.getByLabel('What is recorded').fill('Sound only'); await other.getByRole('button', { name: 'Add the session' }).click(); await expect(other.getByRole('status')).toContainText('The session is added.');
    await man.goto('/privacy/research'); await man.getByRole('link', { name: talk }).click(); await man.waitForLoadState('networkidle'); await clean(man); await man.getByRole('button', { name: /^Yes, for this session/ }).click(); await expect(man.getByText('You are in.')).toBeVisible(); await man.getByRole('link', { name: talk }).click(); await expect(man.locator('[data-session="yes"]')).toContainText('You said yes to this session.');
  } finally { await Promise.all([bc.close(), mc.close()]); }
});

/** F272 (ST-14): what a study found, written by one admin and shown by another; only the men in it read it */
test('the men in a study read what it found, once a second admin has shown it', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const VP = { ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL, viewport: { width: 320, height: 640 } }, bc = await browser.newContext(VP), mc = await browser.newContext(VP), tag = letters(), title = `Synthetic findings study ${tag}`, handle = `stf_${tag}`;
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    const a = await signInAsSyntheticAdmin(page); test.skip(!a, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); const other = await bc.newPage(); expect(await signInAsSyntheticAdmin(other)).toBeTruthy();
    expect((await mc.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).status()).toBe(200);
    const [w1, w2] = (await db.query(`SELECT id FROM operational.accounts WHERE role = 'admin' LIMIT 2`)).rows, id = (await db.query(`INSERT INTO operational.studies (tier, title, about, collects, ethics_by, ethics_ref, checked_how, status, made_by, opened_by, opened_at) VALUES ('B', $1, 'x', 'x', 'x', 'x', 'x', 'open', $2, $3, now()) RETURNING id`, [title, w1.id, w2.id])).rows[0].id;
    await db.query(`WITH m AS (INSERT INTO operational.accounts (handle, role, pass_hash) SELECT $2 || n, 'member', 'x' FROM generate_series(1, 9) n RETURNING id) INSERT INTO operational.study_people (study_id, account_id, said, research_id, version) SELECT $1, id, 'yes', gen_random_uuid(), 1 FROM m`, [id, `sfx_${tag}_`]);
    const man = await mc.newPage(); await man.goto('/privacy/research/helped'); await expect(man.locator('main')).toContainText('You are not in a study now'); await clean(man);
    await page.goto(`/admin/studies/${id}`); await page.getByLabel('What men told us').fill('Only 4 men slept well.'); await page.getByLabel('What changed because of it').fill('Quiet hours start earlier.'); await page.getByRole('button', { name: 'Save what was found' }).click(); await expect(page.getByRole('alert')).toContainText('Leave out any number under 10'); await expect(page.getByLabel('What changed because of it')).toHaveValue('Quiet hours start earlier.');
    await page.getByLabel('What men told us').fill('Most men slept badly in winter.'); await page.getByRole('button', { name: 'Save what was found' }).click(); await expect(page.getByRole('status')).toContainText('A different admin must show it'); await expect(page.getByRole('button', { name: 'Show it to them' })).toHaveCount(0); await clean(page);
    await other.goto(`/admin/studies/${id}`); await other.getByRole('checkbox', { name: /^I checked/ }).check(); await other.getByRole('button', { name: 'Show it to them' }).click(); await expect(other.getByRole('alert')).toContainText('Fewer than 10 men are in this study');
    await man.goto(`/privacy/research/${id}`); await man.waitForLoadState('networkidle'); await man.getByRole('button', { name: 'Yes, I’ll join' }).click(); await expect(man.getByText('You are in.')).toBeVisible(); await man.getByRole('link', { name: /^Your data helped/ }).click(); await expect(man.locator('main')).toContainText('Nothing to read yet.'); await expect(man.locator('main')).not.toContainText('winter'); await clean(man);
    await other.getByRole('checkbox', { name: /^I checked/ }).check(); await clean(other); await other.getByRole('button', { name: 'Show it to them' }).click(); await expect(other.getByRole('status')).toContainText('can read it now');
    await man.reload(); await expect(man.locator('main')).toContainText('Most men slept badly in winter.'); await expect(man.locator('main')).toContainText('Quiet hours start earlier.'); await clean(man);
    await page.goto(`/admin/studies/${id}`); await page.getByRole('button', { name: /^Delete what was found/ }).click(); await expect(page.getByRole('status')).toContainText('No man sees it'); await man.reload(); await expect(man.locator('main')).toContainText('Nothing to read yet.');
  } finally { await db.query('DELETE FROM operational.studies WHERE title = $1', [title]); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [`sfx\\_${tag}%`]); await db.end(); await Promise.all([bc.close(), mc.close()]); }
});
