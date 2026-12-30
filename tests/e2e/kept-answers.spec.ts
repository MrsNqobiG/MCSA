import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { waitsHere } from './jobs-kept';
import { letters } from './made-up';
import { settled } from './targets';

/** F500 (GM-13, GM-47, BM-31, BM-19, ST-13): a time, a task, an answer, an event code and leaving a study wait on his phone with no signal, and go once. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const NEEDS = 'NO DATABASE — this test DID NOT RUN';
const signUp = async (page: Page, handle: string) => {
  await page.context().clearCookies();
  expect((await page.context().request.post(BASE + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).ok()).toBeTruthy();
};
const waiting = (page: Page, n: number) => expect(page.locator(`main [data-waiting="${n}"]`)).toHaveCount(1);
const clean = async (page: Page) => {
  await settled(page); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
};
/** a grootman and his man who may write to each other; the page belongs to the one who signed up last */
async function pair(page: Page, db: pg.Pool, last: 'man' | 'grootman') {
  const [man, groot] = ['ka_' + letters(), 'kb_' + letters()];
  for (const h of last === 'man' ? [groot, man] : [man, groot]) await signUp(page, h);
  const id = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [man, groot])).rows[0].id as string;
  await db.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) SELECT LEAST(m.id, g.id), GREATEST(m.id, g.id), m.id FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [man, groot]);
  return { man, groot, id };
}
const gone = async (db: pg.Pool, ...h: string[]) => { await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [h]); await db.end(); };

test('GM-13: the time he picks waits, a later one takes its place, and it goes by itself, once', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), { man, groot, id } = await pair(page, db, 'man');
  const plans = async () => (await db.query(`SELECT to_char(starts_at AT TIME ZONE 'Africa/Johannesburg', 'HH24:MI') AS t FROM operational.grootman_check_ins WHERE mentorship_id = $1`, [id])).rows.map((r) => r.t);
  try {
    await page.goto(`/grootman/check-in/${id}`); await settled(page); await page.route('**/grootman/check-in/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
    const main = page.locator('main'), pick = async (t: string) => { await main.getByLabel('Day').fill(new Date(Date.now() + 74 * 3_600_000).toISOString().slice(0, 10)); await main.getByLabel('Time').selectOption(t); await main.getByRole('button', { name: 'Send', exact: true }).click(); await expect(main.locator('[data-waiting="1"]')).toContainText(`at ${t}`); };
    await pick('10:00'); await clean(page); await pick('11:30'); expect(await waitsHere(page)).toHaveLength(1); expect(await plans()).toEqual([]);
    await page.unrouteAll(); await page.goto('/better-man'); await expect.poll(plans).toEqual(['11:30']); await expect.poll(() => waitsHere(page)).toEqual([]);
    await page.goto(`/grootman/check-in/${id}`); await expect(main).toHaveAttribute('data-stage', 'waiting'); await waiting(page, 0);
  } finally { await gone(db, man, groot); }
});

test('GM-47: a task whose answer was lost is there once, and one he takes back is never set', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), { man, groot, id } = await pair(page, db, 'grootman');
  const tasks = async () => (await db.query('SELECT count(*)::int AS n FROM operational.grootman_tasks WHERE mentorship_id = $1', [id])).rows[0].n;
  try {
    await page.goto(`/grootman/task/${id}`); await settled(page); const main = page.locator('main');
    const write = async (line: string) => { await main.getByLabel('What kind of task?').selectOption({ index: 1 }); await main.getByLabel('Your line to him').fill(line); await main.getByRole('button', { name: 'Send to him' }).click(); };
    await page.route('**/grootman/task/**', async (r) => { if (r.request().method() !== 'POST') return r.continue(); await r.fetch(); await r.abort(); });
    await write('Phone your brother'); await waiting(page, 1); await expect(main.getByLabel('Your line to him')).toHaveValue(''); await clean(page); expect(await tasks()).toBe(1);
    await page.unrouteAll(); await main.getByRole('button', { name: 'Send what waits' }).click(); await waiting(page, 0); await expect(main.locator('[data-task]')).toHaveCount(1); expect(await tasks()).toBe(1);
    await page.route('**/grootman/task/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
    await write('Fix the gate'); await expect(main.locator('[data-waiting="1"]')).toContainText('Fix the gate'); await main.getByRole('button', { name: /^Take it back ?: a task for him/ }).click(); await expect.poll(() => waitsHere(page)).toEqual([]);
    await page.unrouteAll(); await page.reload(); await settled(page); expect(await tasks()).toBe(1);
  } finally { await gone(db, man, groot); }
});

test('BM-31: his yes waits, is in My plans at once, and reaches his grootman once', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), { man, groot, id } = await pair(page, db, 'grootman');
  const said = async () => (await db.query('SELECT accepted_at IS NOT NULL AS yes FROM operational.grootman_tasks WHERE mentorship_id = $1', [id])).rows.map((r) => r.yes);
  try {
    await page.goto(`/grootman/task/${id}`); await settled(page); await page.getByLabel('What kind of task?').selectOption({ index: 1 }); await page.getByLabel('Your line to him').fill('Phone your brother'); await page.getByRole('button', { name: 'Send to him' }).click(); await expect(page.locator('[data-task="sent"]')).toHaveCount(1);
    await page.context().clearCookies(); await page.goto('/signin'); await settled(page);
    await page.locator('input[name="handle"], input[autocomplete="username"]').first().fill(man); await page.locator('input[type="password"]').first().fill('correct horse battery'); await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((u) => u.pathname !== '/signin'); await page.goto('/better-man/tasks/offer'); await settled(page); const main = page.locator('main');
    await page.route('**/better-man/tasks/offer**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
    await main.getByRole('button', { name: /^Accept/ }).click(); await expect(main.locator('[data-waiting="1"]')).toContainText(`your answer to a task from ${groot}`); await expect(main).toContainText("It's in My plans on this phone now."); await clean(page); expect(await said()).toEqual([false]);
    await page.unrouteAll(); await page.goto('/better-man/plans'); await expect(page.locator('main')).toContainText('Phone your brother'); await expect.poll(said).toEqual([true]); await expect.poll(() => waitsHere(page)).toEqual([]);
  } finally { await gone(db, man, groot); }
});

test('BM-19 and ST-13: the code typed in the hall counts when he is outside again; a wrong one says so; leaving a study waits, joining never does', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), h = 'ke_' + letters(), tag = letters(), main = page.locator('main'); await signUp(page, h);
  const [w1, w2] = (await db.query('SELECT id FROM operational.accounts WHERE handle = $1 UNION ALL SELECT id FROM operational.accounts WHERE handle <> $1 LIMIT 2', [h])).rows.map((r) => r.id);
  const event = (await db.query(`INSERT INTO operational.events (kind, title, about, host, province, place, starts_at, ends_at, code) VALUES ('talk', $1, 'A synthetic talk for a test.', 'MCSA test', 'Gauteng', 'A made-up hall', now() - interval '2 hours', now() + interval '1 hour', 'ABCDEF') RETURNING id`, ['Zz talk ' + tag])).rows[0].id;
  const study = (await db.query(`INSERT INTO operational.studies (tier, title, about, collects, ethics_by, ethics_ref, checked_how, status, made_by, opened_by, opened_at) VALUES ('B', $1, 'x', 'x', 'x', 'x', 'x', 'open', $2, $3, now()) RETURNING id`, ['Zz study ' + tag, w1, w2])).rows[0].id;
  const came = async () => (await db.query('SELECT 1 FROM operational.event_coming WHERE event_id = $1 AND came_at IS NOT NULL', [event])).rowCount;
  const cut = () => page.route(/\/(events\/on|privacy\/research)\//, (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  try {
    await page.goto(`/events/on/${event}`); await settled(page); await cut();
    await main.getByLabel('The code the host shows').fill('zzzzzz'); await main.getByRole('button', { name: 'Check in' }).click(); await waiting(page, 1); await clean(page);
    await page.unrouteAll(); await main.getByRole('button', { name: 'Send what waits' }).click(); await expect(main).toContainText('That is not the code.'); await main.getByRole('button', { name: /^OK, remove it/ }).click(); await waiting(page, 0); expect(await came()).toBe(0);
    await cut(); await main.getByLabel('The code the host shows').fill('abcdef'); await main.getByRole('button', { name: 'Check in' }).click(); await waiting(page, 1);
    await db.query(`UPDATE operational.events SET ends_at = now() - interval '30 minutes' WHERE id = $1`, [event]); // it ended before he had signal
    await page.unrouteAll(); await page.goto('/better-man'); await expect.poll(came).toBe(1); await expect.poll(() => waitsHere(page)).toEqual([]);

    await page.goto(`/privacy/research/${study}`); await settled(page); await cut(); await main.getByRole('button', { name: 'Yes, I’ll join' }).click(); await expect(main.getByRole('alert')).toContainText("MCSA didn't answer"); expect(await waitsHere(page)).toEqual([]);
    await page.unrouteAll(); await main.getByRole('button', { name: 'Yes, I’ll join' }).click(); await page.waitForURL('**did=yes');
    await page.goto(`/privacy/research/${study}`); await settled(page); await cut(); await main.locator('summary', { hasText: 'Leave' }).click(); await main.getByRole('button', { name: 'Yes, leave this study' }).click(); await waiting(page, 1);
    const st = async () => (await db.query('SELECT said, research_id FROM operational.study_people WHERE study_id = $1', [study])).rows; expect((await st())[0].said).toBe('yes');
    await page.unrouteAll(); await page.goto('/better-man'); await expect.poll(st).toEqual([{ said: 'no', research_id: null }]);
  } finally { await db.query('DELETE FROM operational.events WHERE id = $1', [event]); await db.query('DELETE FROM operational.studies WHERE id = $1', [study]); await gone(db, h); }
});

test('N116: an ask to back a Plan waits and goes once; deleted with the Plan, it never goes', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), { man, groot, id } = await pair(page, db, 'man'), main = page.locator('main');
  const shares = async () => (await db.query('SELECT count(*)::int AS n FROM operational.goal_shares WHERE mentorship_id = $1', [id])).rows[0].n;
  const plan = async (name: string) => { await page.goto('/better-man/plans/new'); await page.getByLabel('Body & fitness').check(); await page.getByLabel('Your goal, in your own words').fill(name); await page.getByLabel('When…').fill('Sunday comes'); await page.getByLabel('I will…').fill('walk with my son'); await page.getByRole('button', { name: 'Start', exact: true }).click(); await page.waitForURL(/plans\/\d+/); return page.url().match(/plans\/(\d+)/)![1]; };
  const ask = async (p: string) => { await page.goto(`/better-man/plans/cosign/choose?plan=${p}`); await settled(page); await main.getByRole('radio', { name: new RegExp(groot) }).check(); await main.getByRole('checkbox').check(); await main.getByRole('button', { name: 'Send', exact: true }).click(); await waiting(page, 1); };
  const cut = () => page.route('**/cosign/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  try {
    const one = await plan('Be a better father'); await cut(); await ask(one); await clean(page); await expect(main.getByRole('radio')).toHaveCount(0); expect(await shares()).toBe(0);
    await page.goto('/settings/waiting'); await expect(page.locator('main[data-state="ok"]')).toContainText('your ask to back a Plan'); await expect(page.locator('main')).not.toContainText('Be a better father');
    await page.unrouteAll(); await page.goto('/better-man'); await expect.poll(shares).toBe(1); await expect.poll(() => waitsHere(page)).toEqual([]);
    const two = await plan('Fix the roof'); await cut(); await ask(two);
    await page.goto(`/better-man/plans/${two}`); await main.getByRole('button', { name: 'Delete', exact: true }).click(); await main.getByRole('button', { name: 'Yes, delete it' }).click(); await page.waitForURL((u) => !u.pathname.endsWith(two)); expect(await waitsHere(page)).toEqual([]);
    await page.unrouteAll(); await page.goto('/better-man'); await settled(page); expect(await shares()).toBe(1);
  } finally { await gone(db, man, groot); }
});
