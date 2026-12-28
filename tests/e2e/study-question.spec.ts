import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { letters } from './made-up';
import { LETTER } from '../helpers/made-up-letter';
import { settled, signInAsSyntheticAdmin, submitForm } from './targets';

/** F395 (ST-26): the short research question on Home. Made-up study; quiet hours are set to none so the test does not depend on the clock. */
test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 320, height: 640 } });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO OWNER DATABASE — this test DID NOT RUN'); });
const sql = async (q: string, v: unknown[] = []) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { return (await db.query(q, v)).rows; } finally { await db.end(); } };
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
/** a man who joined yesterday a study whose first question is due from midnight on */
const inStudy = async (page: Page, baseURL: string) => {
  const handle = 'sqe_' + letters(), study = randomUUID(), title = 'Made-up sleep study ' + letters(), rid = randomUUID();
  expect((await page.request.post('/api/auth/signup', { headers: { origin: baseURL }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).status()).toBe(200);
  const me = (await sql('SELECT id FROM operational.accounts WHERE handle = $1', [handle]))[0].id;
  await sql(`INSERT INTO operational.studies (id, tier, title, about, collects, ethics_by, ethics_ref, checked_how, status, opened_at, version, questions) VALUES ($1, 'B', $2, 'How men sleep.', 'One question a day.', 'Made-up ethics committee', 'MADE-UP-3', 'x', 'open', now(), 1, $3)`, [study, title, JSON.stringify([{ ask: 'How did you sleep?', choices: ['Badly', 'So so', 'Well'], at: 0 }])]);
  await sql(`INSERT INTO operational.study_people (study_id, account_id, said, research_id, version, said_at) VALUES ($1, $2, 'yes', $3, 1, (date_trunc('day', now() AT TIME ZONE 'Africa/Johannesburg') - interval '1 hour') AT TIME ZONE 'Africa/Johannesburg')`, [study, me, rid]);
  await sql('INSERT INTO operational.my_reminders (account_id, at_minute, quiet_from, quiet_to) VALUES ($1, 1080, 0, 0)', [me]);
  return { title, study, me, answers: () => sql('SELECT question, choice FROM analytics.study_answers WHERE research_id = $1', [rid]), asked: () => sql('SELECT question FROM operational.study_asks WHERE account_id = $1', [me]), end: () => sql('DELETE FROM operational.studies WHERE id = $1', [study]) };
};

test('Home shows only that a question waits; he opens it, answers, and it is saved once; he reads it back and leaves', async ({ page, baseURL }) => {
  const s = await inStudy(page, baseURL!), part = page.locator('[data-screen-code="ST-26"]');
  try {
    await page.goto('/?screen=home'); await expect(part).toContainText('A study you joined has one short question'); await expect(page.locator('body')).not.toContainText(s.title); await expect(part).not.toContainText('sleep');
    const [see, skip] = await Promise.all([part.getByRole('button', { name: 'See it' }).boundingBox(), part.getByRole('button', { name: 'Skip' }).boundingBox()]); expect(Math.abs(see!.height - skip!.height)).toBeLessThan(1);
    await part.getByRole('button', { name: 'See it' }).click(); await expect(part).toContainText(`${s.title}. Approved by Made-up ethics committee.`); for (const d of ['light', 'dark']) { await page.evaluate((x) => document.documentElement.setAttribute('data-theme', x), d); await clean(page); }
    await part.getByRole('button', { name: 'Send' }).click(); await expect(part.getByRole('alert')).toHaveText('Pick an answer first, or skip.'); expect(await s.asked()).toEqual([]);
    // no signal: his answer waits on the screen, says so, and goes by itself
    await part.getByLabel('Well').check(); await page.route('**/api/study-question', (r) => r.abort()); await part.getByRole('button', { name: 'Send' }).click(); await expect(part).toContainText('Not sent yet. No signal.'); expect(await s.answers()).toEqual([]);
    await page.unroute('**/api/study-question'); await page.evaluate(() => window.dispatchEvent(new Event('online'))); await expect(part).toContainText('Sent. Thank you.'); expect(await s.answers()).toEqual([{ question: 0, choice: 2 }]);
    await page.reload(); await expect(page.locator('[data-today="ok"]')).toBeVisible(); await expect(part).toHaveCount(0); // once a day
    await page.goto(`/privacy/research/${s.study}`); await page.getByText('Your answers so far').click(); await expect(page.locator('[data-mine]')).toContainText('Day 1. How did you sleep?'); await expect(page.locator('[data-mine]')).toContainText('Well'); await clean(page);
    await page.getByText('Leave this study').first().click(); await page.getByRole('button', { name: 'Yes, leave this study' }).click(); await page.waitForURL('**/privacy/research?did=left'); expect(await s.answers()).toEqual([]);
  } finally { await s.end(); }
});
test('one tap skips it, from the closed line, and nothing is kept as an answer', async ({ page, baseURL }) => {
  const s = await inStudy(page, baseURL!), part = page.locator('[data-screen-code="ST-26"]');
  try { await page.goto('/?screen=home'); await part.getByRole('button', { name: 'Skip' }).click(); await expect(part).toContainText('Skipped. That changes nothing.'); expect(await s.answers()).toEqual([]); expect(await s.asked()).toHaveLength(1); } finally { await s.end(); }
});
test('an admin writes the questions, a different one opens them, and a man reads every one before he can join', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); const VP = { ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL, viewport: { width: 320, height: 640 } }, bc = await browser.newContext(VP), mc = await browser.newContext(VP), title = `Synthetic food study ${letters()}`;
  try {
    const a = await signInAsSyntheticAdmin(page); test.skip(!a, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); const other = await bc.newPage(); expect(await signInAsSyntheticAdmin(other)).toBeTruthy();
    await page.goto('/admin/studies'); await page.getByLabel('Name men will see').fill(title); await page.getByRole('radio', { name: 'Questions over some time' }).check(); await page.getByRole('button', { name: 'Start the draft' }).click();
    await page.getByLabel('The study in plain words').fill('We ask what men eat.'); await page.getByLabel('What would be collected').fill('One question a day for a week.'); await page.getByLabel('The ethics committee that approved it').fill('Synthetic ethics committee'); await page.getByLabel('Its reference').fill('SYNTHETIC-2'); await page.getByRole('button', { name: 'Save the draft' }).click(); await expect(page.getByRole('status')).toContainText('Saved.');
    const one = page.getByRole('group', { name: 'Question 1' }); await one.getByLabel('What he is asked').fill('Did you eat today?'); await one.getByLabel(/^Answers/).fill('Yes'); await page.getByRole('button', { name: 'Save the questions' }).click();
    await expect(page.getByRole('alert')).toContainText('at least two answers'); await expect(one.getByLabel('What he is asked')).toHaveValue('Did you eat today?'); await clean(page); // what was typed is still there
    await one.getByLabel(/^Answers/).fill('Yes\nNo'); await one.getByLabel('From what time').selectOption('12:00'); await page.getByRole('button', { name: 'Save the questions' }).click(); await expect(page.getByRole('status')).toContainText('The questions are saved.'); await expect(one.getByLabel(/^Answers/)).toHaveValue('Yes\nNo'); await clean(page);
    await page.getByLabel(/^PDF, JPG or PNG/).setInputFiles({ name: 'letter.pdf', mimeType: 'application/pdf', buffer: LETTER }); await submitForm(page, page.getByRole('button', { name: 'Save the letter' })); await expect(page.getByRole('status')).toContainText('The letter is saved.'); await other.goto(page.url().split('?')[0]); await Promise.all([other.waitForEvent('download'), other.getByRole('link', { name: 'Open the ethics letter' }).click()]); await other.getByLabel('How did you check the ethics approval?').fill('I read the letter.'); await other.getByRole('button', { name: 'Open it to men' }).click(); await expect(other.locator('main')).toContainText('Yes · No. From 12:00.'); await expect(other.locator('main')).toContainText('The totals show here once the study is closed.'); await clean(other);
    const id = other.url().match(/studies\/([\w-]+)/)![1], man = await mc.newPage(); expect((await mc.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: 'sqm_' + letters(), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).status()).toBe(200);
    await man.goto(`/privacy/research/${id}`); await expect(man.locator('[data-questions]')).toContainText('Did you eat today?'); await expect(man.locator('main')).toContainText('MCSA asks these on Home'); await expect(man.locator('main')).not.toContainText('collects nothing'); await clean(man);
    await other.getByRole('checkbox', { name: /^Yes, close it/ }).check(); await other.getByRole('button', { name: 'Close the study' }).click(); await expect(other.locator('[data-totals]')).toContainText('Answered by: fewer than 10.'); await clean(other);
  } finally { await sql('DELETE FROM operational.studies WHERE title = $1', [title]); await bc.close(); await mc.close(); }
});
