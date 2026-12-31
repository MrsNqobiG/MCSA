import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { letters } from './made-up';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F506: six staff lists that stopped at a number. Each says there are more, gives them, keeps the place, and the last row can be used. The made-up rows sort last. 320 px. */
const small = async (p: Page) => { await p.setViewportSize({ width: 320, height: 640 }); await p.emulateMedia({ reducedMotion: 'reduce' }); };
const clean = async (p: Page) => { expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
/** opens the list, sees that it stops, and goes on until the last row is there: the row he was at is still on his screen */
async function reach(p: Page, url: string, rows: string, last: string, size: number, more = 'Show older ones'): Promise<void> {
  await p.goto(url); const all = p.locator(rows), end = all.filter({ hasText: last }), next = p.getByRole('link', { name: more });
  await expect(all).toHaveCount(size); await expect(end).toHaveCount(0);
  for (let n = 1; n < 20 && !(await end.count()); n++) { const at = await all.nth(size * n - 1).getAttribute('id'); await next.click(); await p.waitForURL(new RegExp(`pages=${n + 1}#`)); await expect(p.locator(`[id="${at}"]`)).toBeInViewport(); expect(await all.count()).toBeGreaterThan(size * n); }
  await expect(end).toHaveCount(1); await clean(p);
}

test('every row of six staff lists can be reached', async ({ page: pro, browser, baseURL }) => {
  test.setTimeout(180_000); const boss = await (await browser.newContext({ ignoreHTTPSErrors: true, baseURL })).newPage(); for (const p of [pro, boss]) await small(p);
  const me = await signInAsSyntheticExpert(pro); test.skip(!me || !process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const w = letters(), last = (what: string) => `${what} ${w} zz`, name = `$2 || CASE i WHEN $3::int THEN 'zz' ELSE 'n' || chr(96 + i / 26 + 1) || chr(97 + i % 26) END`;
  try {
    const id = (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [me])).rows[0].id as string;
    const put = (sql: string, what: string, n: number) => db.query(sql.replace('NAME', name), [id, `${what} ${w} `, n]);
    await put(`INSERT INTO operational.staff_thanks (to_id, words, captured_at) SELECT $1, NAME, timestamptz '2001-06-01' - (i || ' days')::interval FROM generate_series(1, $3) i`, 'Thanks', 21);
    // his newest first; the admin's longest waiting first: so the last one is the oldest for him, and another is the last for the admin
    await put(`INSERT INTO operational.pro_talks (author_id, title, about, starts_at, minutes, kind, words_plan, questions, may_record, captured_at, updated_at) SELECT $1, NAME, 'A made-up talk for this test.', timestamptz '2099-01-01', 45, 'audio', 'A written copy', false, false, timestamptz '2001-06-01' - (i || ' days')::interval, timestamptz '2098-01-01' + (i || ' days')::interval FROM generate_series(1, $3) i`, 'Talk', 21);
    await db.query(`INSERT INTO operational.goodbye_answers (body, captured_at) SELECT $1 || CASE i WHEN 51 THEN 'zz' ELSE 'n' || i END, date_trunc('month', timestamptz '2001-06-01') - (i || ' months')::interval FROM generate_series(1, 51) i`, [`Bye ${w} `]);
    await boss.goto('/admin/sessions/check-in'); await boss.locator('[name="who"]').selectOption(me as string); await boss.locator('[name="words"]').fill(last('Ask')); await boss.getByRole('button', { name: 'Send' }).click(); await expect(boss.getByRole('status')).toContainText('Sent');
    await db.query(`INSERT INTO operational.quality_checkins (id, account_id, ask_enc, answer_enc, answered_at, asked_at) SELECT gen_random_uuid(), account_id, ask_enc, ask_enc, now(), timestamptz '2001-06-01' - (i || ' days')::interval FROM operational.quality_checkins, generate_series(1, 21) i WHERE account_id = $1`, [id]);

    await reach(pro, '/expert/thanks', 'ul.rows li[id^="t-"]', last('Thanks'), 20);
    await reach(pro, '/expert/talks', 'li[data-talk]', last('Talk'), 20);
    const lastTalk = pro.locator('li[data-talk]').filter({ hasText: last('Talk') });
    await lastTalk.getByRole('button', { name: /^Take back/ }).click(); await expect(pro.getByRole('status')).toContainText('Taken back'); expect((await db.query('SELECT 1 FROM operational.pro_talks WHERE title = $1', [last('Talk')])).rowCount).toBe(0);
    await db.query(`INSERT INTO operational.pro_talks (author_id, title, about, starts_at, minutes, kind, words_plan, questions, may_record, updated_at) VALUES ($1, $2, 'A made-up talk for this test.', '2099-01-01', 45, 'audio', 'A written copy', false, false, '2099-01-01')`, [id, last('Talk')]);
    await reach(boss, '/admin/talks', 'section[data-talk]', last('Talk'), 20, 'Show more');
    // a refusal keeps the longer list open, with what was typed
    const open = boss.locator('section[data-talk]').filter({ hasText: last('Talk') }); await open.locator('[name="from"]').fill('2001-01-01T10:00'); await open.locator('[name="join"]').fill('https://example.org/talk'); await open.getByRole('button', { name: /^Show Talk/ }).click(); await expect(boss.getByRole('alert')).toBeVisible(); await expect(open.locator('[name="join"]')).toHaveValue('https://example.org/talk');
    await reach(boss, '/admin/thanks', 'ul.rows li[id^="t-"]', last('Thanks'), 20);

    await boss.goto('/admin/sessions/check-in'); const asked = boss.locator('[data-asked] li'); await expect(asked).toHaveCount(20); const had = await asked.count(); await boss.getByRole('link', { name: 'Show older ones' }).click(); await boss.waitForURL(/pages=2#q-/); expect(await asked.count()).toBeGreaterThan(had); await expect(asked.nth(19)).toBeInViewport(); await clean(boss);
    await reach(boss, '/admin/goodbyes', 'main li[id^="g-"]', last('Bye'), 50);
    await boss.locator('main li').filter({ hasText: last('Bye') }).getByRole('button').click(); await expect(boss.getByText('Removed for good.')).toBeVisible(); await expect(boss).toHaveURL(/pages=/); expect((await db.query('SELECT 1 FROM operational.goodbye_answers WHERE body = $1', [last('Bye')])).rowCount).toBe(0);
  } finally {
    await db.query('DELETE FROM operational.goodbye_answers WHERE body LIKE $1', [`Bye ${w} %`]); await db.query('DELETE FROM operational.quality_checkins WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)', [me]);
    await db.query('DELETE FROM operational.pro_talks WHERE title LIKE $1', [`Talk ${w} %`]); await db.query('DELETE FROM operational.staff_thanks WHERE words LIKE $1', [`Thanks ${w} %`]); await db.end(); await boss.context().close();
  }
});

test('lessons (F507): a new one to publish is there however many are live, and every one can be reached', async ({ page: pro, browser, baseURL }) => {
  test.setTimeout(180_000); const boss = await (await browser.newContext({ ignoreHTTPSErrors: true, baseURL })).newPage(); for (const p of [pro, boss]) await small(p);
  const me = await signInAsSyntheticExpert(pro); test.skip(!me || !process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const w = letters(), last = `Lesson ${w} zz`;
  try {
    await db.query(`INSERT INTO operational.pro_lessons (author_id, title, body, sources, status, signed_at, live_at, updated_at) SELECT a.id, 'Lesson ' || $2 || CASE i WHEN 51 THEN ' zz' WHEN 0 THEN ' new' ELSE ' n' || chr(96 + i / 26 + 1) || chr(97 + i % 26) END, repeat('Made-up words. ', 40), 'Made-up source', CASE i WHEN 0 THEN 'approved' ELSE 'live' END, now(), CASE WHEN i > 0 THEN timestamptz '2001-06-01' END, timestamptz '2001-06-01' - (i || ' days')::interval FROM operational.accounts a, generate_series(0, 51) i WHERE a.handle = $1`, [me, w]);
    const row = (p: Page, words: string) => p.locator('li[id^="l-"]').filter({ hasText: words });
    await boss.goto('/admin/lessons'); await expect(row(boss, `Lesson ${w} new`)).toBeVisible(); await expect(row(boss, last)).toHaveCount(0);
    for (let n = 1; n < 20 && !(await row(boss, last).count()); n++) { await boss.getByRole('link', { name: 'Show older ones' }).click(); await boss.waitForURL(new RegExp(`pages=${n + 1}#l-`)); }
    await clean(boss); await row(boss, last).getByRole('link', { name: `Take down ${last}` }).click(); await expect(boss.getByRole('heading', { level: 1 })).toBeVisible(); await expect(boss.locator('main')).toContainText(last);
    await pro.goto('/expert/lessons'); const his = row(pro, `Lesson ${w}`); await expect(his).toHaveCount(50); await expect(row(pro, last)).toHaveCount(0); const at = await his.nth(49).getAttribute('id');
    await pro.getByRole('link', { name: 'Show older ones' }).click(); await expect(row(pro, last)).toHaveCount(1); await expect(pro.locator(`[id="${at}"]`)).toBeInViewport(); await expect(his).toHaveCount(52); await clean(pro);
  } finally { await db.query('DELETE FROM operational.pro_lessons WHERE title LIKE $1', [`Lesson ${w} %`]); await db.end(); await boss.context().close(); }
});

test('events and studies (F510): every one can be reached, by a man and by an admin, and the filter he picked stays', async ({ page: man, browser, baseURL }) => {
  test.setTimeout(180_000); const boss = await (await browser.newContext({ ignoreHTTPSErrors: true, baseURL })).newPage(); for (const p of [man, boss]) await small(p);
  test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const w = letters(), last = (what: string) => `Zz ${what} ${w} zz`;
  try {
    await db.query(`INSERT INTO operational.events (kind, title, about, host, province, place, starts_at, ends_at) SELECT 'walk', $1 || CASE i WHEN 51 THEN 'zz' ELSE 'n' || i END, 'A made-up walk for a test.', 'MCSA test', 'Limpopo', 'A made-up park', timestamptz '2098-01-01' + (i || ' days')::interval, timestamptz '2098-01-01 02:00' + (i || ' days')::interval FROM generate_series(1, 51) i`, [`Zz Walk ${w} `]);
    const [a, b] = (await db.query(`SELECT id FROM operational.accounts WHERE role = 'admin' LIMIT 2`)).rows;
    await db.query(`INSERT INTO operational.studies (tier, title, about, collects, ethics_by, ethics_ref, checked_how, status, made_by, opened_by, opened_at, closed_at, captured_at) SELECT 'B', $1 || CASE i WHEN 51 THEN 'zz' ELSE 'n' || i END, 'x', 'x', 'x', 'x', 'x', 'closed', $2, $3, timestamptz '2001-06-01', timestamptz '2001-06-01', timestamptz '2001-06-01' - (i || ' days')::interval FROM generate_series(1, 51) i`, [`Zz Study ${w} `, a.id, b.id]);
    await reach(boss, '/admin/studies', 'li[id^="s-"]', last('Study'), 50);
    await reach(boss, '/admin/events', 'li[id^="e-"]', last('Walk'), 50, 'Show later ones');
    await reach(man, '/events', 'li[id^="e-"]', last('Walk'), 50, 'Show later ones');
    await reach(man, '/events?province=Limpopo&type=walk', 'li[id^="e-"]', last('Walk'), 50, 'Show later ones'); expect(new URL(man.url()).searchParams.get('province')).toBe('Limpopo');
    // the last one can be used: called off from the longer list, which stays when the words are missing
    const row = boss.locator('li[id^="e-"]').filter({ hasText: last('Walk') }); await row.getByText('Call it off').click(); await row.locator('[name="reason"]').fill('Heavy rain.'); await row.getByRole('button').click(); await expect(boss.getByRole('status')).toContainText('Called off');
    expect((await db.query('SELECT off_reason FROM operational.events WHERE title = $1', [last('Walk')])).rows).toEqual([{ off_reason: 'Heavy rain.' }]);
  } finally { await db.query('DELETE FROM operational.events WHERE title LIKE $1', [`Zz Walk ${w} %`]); await db.query('DELETE FROM operational.studies WHERE title LIKE $1', [`Zz Study ${w} %`]); await db.end(); await boss.context().close(); }
});
