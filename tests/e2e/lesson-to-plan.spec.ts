import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { test, expect, openFresh } from './signal';
import { letters } from './made-up';
import { signInAsSyntheticExpert, turn } from './targets';

/** F427 (N115) — a lesson by a professional becomes his own Plan: the goal, or his own words, kept encrypted on his phone, with no signal, and never sent.
 *  How a lesson gets its two looks and goes up is pro-lessons.spec.ts; here it is up already. Synthetic words only. */
test.use({ serviceWorkers: 'allow', viewport: { width: 320, height: 640 }, contextOptions: { reducedMotion: 'reduce' } });
const GOAL = 'Listen for five minutes, twice this week';

test('from a lesson to a Plan: the goal that was offered, or his own words; it starts with no signal and nothing of it is sent', async ({ page, signal, browser, baseURL }) => {
  test.setTimeout(120_000);
  const staff = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), by = await signInAsSyntheticExpert(await staff.newPage()); await staff.close();
  test.skip(!by || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const up = async (title: string, goals: string[]) => (await db.query(`INSERT INTO operational.pro_lessons (author_id, title, body, sources, goals, status, signed_at, live_at)
    SELECT id, $2, 'Listen a little longer than feels natural.', 'A made-up study', $3, 'live', now(), now() FROM operational.accounts WHERE handle = $1 RETURNING id`, [by, title, goals])).rows[0].id as string;
  const tag = letters(), withGoal = await up('Listen first ' + tag, [GOAL]), bare = await up('Sit with it ' + tag, []), blanks = await up('Walk it off ' + tag, ['Walk [number] times by [day]']), towards = await up('One step ' + tag, ['Take one step towards [aim]']);
  try {
    const sent: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET') sent.push(`${r.method()} ${new URL(r.url()).pathname} ${r.postData() ?? ''}`); });
    const clean = async () => { expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
    const goal = page.getByLabel('Your goal, in your own words'), main = page.locator('main');

    // a lesson with no goal still lets him start one in his own words
    await page.goto('/better-man/lessons/' + bare);
    await expect(main).toContainText('Start a Plan in your own words.');
    await clean();
    await page.getByRole('button', { name: 'Write my own' }).click();
    await page.waitForURL('**/better-man/plans/new');
    await expect(main).toContainText('From the lesson Sit with it ' + tag);
    await expect(goal).toHaveValue('');

    // F448 (N120): a goal with blanks; the number and the day are his, picked on his phone
    await page.goto('/better-man/lessons/' + blanks);
    const day = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10), said = new Intl.DateTimeFormat('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(day));
    await page.getByRole('button', { name: 'Walk … times by …' }).click();
    const go = page.getByRole('button', { name: 'Start with this goal' });
    await page.getByLabel('Your number').fill('100'); await page.getByLabel('Your day').fill(day); await expect(go).toBeDisabled();
    await page.getByLabel('Your number').fill('3'); await expect(main).toContainText(`Walk 3 times by ${said}`); await clean(); await go.click();
    await page.waitForURL('**/better-man/plans/new'); await expect(goal).toHaveValue(`Walk 3 times by ${said}`);
    expect(sent.filter((s) => s.includes('Walk'))).toEqual([]);

    // F453 (N120): what it is for, from the list of N98. A visitor picks; a man who picked before finds his own first
    const what = page.getByLabel('What it is for'), step = page.getByRole('button', { name: 'Take one step towards …' });
    await page.goto('/better-man/lessons/' + towards); await step.click(); await expect(go).toBeDisabled(); await expect(what.locator('option')).toHaveCount(11);
    expect((await page.request.post('/api/auth/signup', { data: { handle: 'la_' + tag, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: signal.url } })).ok()).toBe(true);
    await db.query(`INSERT INTO operational.profiles (account_id, aims, aims_for) SELECT id, '{trade}', 'nobody' FROM operational.accounts WHERE handle = $1 ON CONFLICT (account_id) DO UPDATE SET aims = EXCLUDED.aims`, ['la_' + tag]);
    await page.goto('/better-man/lessons/' + towards); await step.click(); await expect(what).toHaveValue('A trade or a qualification'); await expect(what.locator('option').nth(1)).toHaveText('A trade or a qualification (you picked this)');
    await expect(main).toContainText('Take one step towards a trade or a qualification'); await clean();
    await what.selectOption('Steady work'); await go.click(); await page.waitForURL('**/better-man/plans/new'); await expect(goal).toHaveValue('Take one step towards steady work');
    expect(sent.filter((s) => /steady work|one step/i.test(s))).toEqual([]);

    await page.goto('/better-man/lessons/' + withGoal);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.getByRole('button', { name: GOAL }).click();
    await page.waitForURL('**/better-man/plans/new'); // the goal and the lesson are not in the address
    await expect(main).toContainText('From the lesson Listen first ' + tag);
    await expect(goal).toHaveValue(GOAL);
    await expect(main).toContainText('Who sees it: only you.');
    await turn(page, 'dark');
    await clean();
    await page.waitForLoadState('networkidle');

    await signal.cut(page);
    await goal.fill(GOAL + ' with my son');
    await page.getByLabel('Fatherhood & relationships').check();
    await page.getByLabel('When…').fill('supper finishes');
    await page.getByLabel('I will…').fill('sit with him');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.waitForURL(/\/better-man\/plans\/\d+\?started=1$/);
    await expect(main).toContainText('Your Plan has started.');
    await expect(main).toContainText('When supper finishes, I will sit with him.');
    await expect(page.getByRole('link', { name: /journal/i }).first()).toBeVisible();

    await openFresh(page, '/better-man/plans'); // still no signal: it comes from his phone
    await expect(page.locator('a.plan', { hasText: GOAL + ' with my son' })).toBeVisible();
    expect(sent.filter((s) => /listen|supper|son/i.test(s))).toEqual([]);
    const stored = await page.evaluate(async () => { const all: string[] = [JSON.stringify(localStorage)];
      for (const d of await indexedDB.databases()) { const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(d.name!); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
        for (const s of db.objectStoreNames) all.push(JSON.stringify(await new Promise((ok) => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result.map((v) => Object.values(v ?? {}).map((x) => (x instanceof ArrayBuffer || ArrayBuffer.isView(x) ? new TextDecoder().decode(x as ArrayBuffer) : x)))); }))); db.close(); }
      return all.join('\n'); });
    expect(stored).not.toContain('sit with him');
    // a Plan he starts on his own names no lesson
    await openFresh(page, '/better-man/plans/new');
    await expect(goal).toBeVisible();
    await expect(main).not.toContainText('From the lesson');
  } finally { await db.query('DELETE FROM operational.pro_lessons WHERE id = ANY($1)', [[withGoal, bare, blanks, towards]]); await db.end(); }
});
