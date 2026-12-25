import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticAdmin } from './targets';

/** N80 (F215) — he presses a button and nothing gets through: he stays on the page, what he picked or typed is still there, he is told, and nothing says "sent". */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const signUp = async (ctx: BrowserContext, origin: string, handle: string) => expect((await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } })).ok()).toBeTruthy();
const cut = (page: Page) => page.route('**', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.fallback()));
const mend = (page: Page) => page.unrouteAll({ behavior: 'ignoreErrors' });
const told = async (page: Page, code: string) => {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: "MCSA didn't answer" })).toBeVisible();
  await expect(page.getByText(/^(Sent|Saved|Done)\b/)).toHaveCount(0);
  await expect(page.locator('main button:disabled')).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${page.url()} ${v.id}`)).toEqual([]);
};

test('no signal: asking for a grootman, a break, stepping back and asking for a Fireside keep what he filled in; with signal the same press works', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`nm_${tag}`, `ng_${tag}`], db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg); const [man, groot] = await Promise.all(ctxs.map((c) => c.newPage()));
    // a man asks for a grootman
    await man.goto('/grootman/ask', { waitUntil: 'networkidle' }); await cut(man);
    const lang = man.locator('select[name="language"]'); await lang.selectOption({ index: 2 }); const picked = await lang.inputValue();
    await man.getByRole('button', { name: 'Ask for a grootman' }).click(); await told(man, 'A25'); await expect(lang).toHaveValue(picked);
    await mend(man); await man.getByRole('button', { name: 'Ask for a grootman' }).click(); await expect(man.getByRole('button', { name: 'Stop looking' })).toBeVisible(); await expect(man.getByText("MCSA didn't answer")).toHaveCount(0);
    // his words for a new Fireside
    await man.goto('/firesides/request', { waitUntil: 'networkidle' }); await cut(man);
    const name = 'Early shift ' + tag, why = 'Men who start work at four';
    await man.getByLabel('Name').fill(name); await man.locator('[name="purpose"]').fill(why); await man.locator('select[name="language"]').selectOption('English');
    await man.locator('form button[type="submit"]').click(); await told(man, 'N7'); await expect(man.getByLabel('Name')).toHaveValue(name); await expect(man.locator('[name="purpose"]')).toHaveValue(why);
    // it lands, the answer is lost, he presses again: one request
    await mend(man); let lost = 0; await man.route('**/firesides/request**', async (r) => { if (r.request().method() === 'POST' && !lost) { lost = 1; await r.fetch(); await r.abort(); } else await r.fallback(); });
    await man.locator('form button[type="submit"]').click(); await expect.poll(() => lost).toBe(1); await told(man, 'N7');
    await man.locator('form button[type="submit"]').click(); await expect(man.locator('[data-request-status="pending"]')).toBeVisible();
    expect((await db.query('SELECT count(*)::int AS n FROM operational.fireside_requests WHERE name = $1', [name])).rows[0].n).toBe(1);
    // a grootman: his break, then stepping back
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source, created) SELECT m.id, g.id, 'e2e', now() FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    await groot.goto('/grootman/break', { waitUntil: 'networkidle' }); await cut(groot);
    await groot.getByRole('button', { name: 'Start my break' }).click(); await told(groot, 'GM-34'); await expect(groot.getByRole('button', { name: 'Start my break' })).toBeVisible();
    await mend(groot); await groot.goto('/grootman/step-back', { waitUntil: 'networkidle' }); await cut(groot);
    await groot.getByRole('button', { name: 'Step back' }).click(); await told(groot, 'GM-35'); await expect(groot.locator('main')).toHaveAttribute('data-stage', 'before');
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});

test('connected, but no answer ever comes: the button stops waiting by itself and he can press again', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000);
  const ctx = await browser.newContext({ ...VP, baseURL });
  try {
    await signUp(ctx, baseURL!, 'nh_' + randomBytes(4).toString('hex')); const page = await ctx.newPage();
    await page.goto('/grootman/ask', { waitUntil: 'networkidle' }); await page.route('**/grootman/ask**', (r) => (r.request().method() === 'POST' ? new Promise(() => {}) : r.fallback()));
    await page.getByRole('button', { name: 'Ask for a grootman' }).click(); await expect(page.getByRole('button', { name: 'One moment…' })).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: "MCSA didn't answer" })).toBeVisible({ timeout: 20_000 }); await told(page, 'A25');
    await mend(page); await page.getByRole('button', { name: 'Ask for a grootman' }).click(); await expect(page.getByRole('button', { name: 'Stop looking' })).toBeVisible();
    // the form kit's pages, the same
    await page.goto('/firesides/request', { waitUntil: 'networkidle' }); await page.getByLabel('Fireside name').fill('Night Shift'); await page.getByLabel('What is this Fireside for?').fill('For men who work nights.');
    await page.locator('select[name="language"]').selectOption('English'); await page.route('**/firesides/request**', (r) => (r.request().method() === 'POST' ? new Promise(() => {}) : r.fallback()));
    await page.getByRole('button', { name: 'Send request' }).click(); await expect(page.getByRole('alert').filter({ hasText: "MCSA didn't answer" })).toBeVisible({ timeout: 20_000 }); await told(page, 'N7');
    await expect(page.getByLabel('Fireside name')).toHaveValue('Night Shift'); await mend(page); await page.getByRole('button', { name: 'Send request' }).click(); await expect(page.locator('[data-request-status="pending"]')).toBeVisible();
  } finally { await ctx.close(); }
});

test('the pages with no app code: with no signal his picks stay on the page and nothing is sent; with signal the same press saves', async ({ page, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 640 });
  await signUp(page.context(), baseURL!, 'np_' + randomBytes(4).toString('hex')); await page.goto('/profile/aims', { waitUntil: 'networkidle' });
  const pick = page.locator('main input[type="checkbox"]').nth(1), save = page.locator('main form button').last(), posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST') posts.push(r.url()); });
  await pick.check(); await page.context().setOffline(true); await save.click();
  await expect(page.getByRole('alert')).toContainText('Nothing was sent. What you filled in is still here.'); await expect(pick).toBeChecked(); expect(posts).toEqual([]);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.context().setOffline(false); await save.dblclick(); await expect(page.getByRole('status')).toContainText('Saved'); expect(posts).toHaveLength(1);
  // an old "Saved." never stands beside a press that did not go
  await page.context().setOffline(true); await save.click(); await expect(page.getByRole('alert')).toContainText('Nothing was sent'); await expect(page.getByText('Saved.')).toHaveCount(0); await page.context().setOffline(false);
  await page.goto('/profile/aims'); await expect(pick).toBeChecked();
});

test("a staff member's typed reason stays when the signal goes; the press that works carries which button it was", async ({ page }) => {
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/admin/approvals', { waitUntil: 'networkidle' }); await page.getByText('Give somebody a staff role').click();
  const why = page.getByLabel(/Why he should have it/), name = page.getByLabel('His name in the app'), ask = page.getByRole('button', { name: 'Ask for this role' });
  await name.fill('nobody_' + randomBytes(4).toString('hex')); await why.fill('Screened on Monday, said yes'); await page.getByLabel('He said yes to this role').check();
  await page.context().setOffline(true); await ask.click(); await expect(page.getByRole('alert')).toContainText('This needs signal. Nothing was sent.'); await expect(why).toHaveValue('Screened on Monday, said yes');
  await page.context().setOffline(false); await ask.click(); await expect(page.getByRole('alert')).not.toContainText('needs signal'); await expect(why).toHaveValue('Screened on Monday, said yes'); // the server's own answer: no such man
});

test('the moderator desk, after moving around inside the app: his note stays with no signal, and one press sends once', async ({ page, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); void baseURL;
  await page.goto('/verify', { waitUntil: 'networkidle' }); await page.goto('/moderate', { waitUntil: 'networkidle' });
  expect(await page.evaluate(() => document.querySelectorAll('meta[name="plain-forms"]').length)).toBe(1);
  // a form of the page's own kind, with no action behind it that changes anything
  await page.evaluate(() => { const f = document.createElement('form'); f.method = 'POST'; f.action = '/moderate?/nothing'; f.innerHTML = '<label>Note<textarea name="note"></textarea></label><button name="go" value="1">Press</button>'; document.querySelector('main')!.append(f); for (const s of [1, 2]) { const e = document.createElement('script'); e.src = '/plain-forms.js?again=' + s; document.head.append(e); } });
  await page.waitForLoadState('networkidle'); const posts: (string | null)[] = []; page.on('request', (r) => { if (r.method() === 'POST') posts.push(r.postData()); });
  await page.getByLabel('Note', { exact: true }).fill('words he typed'); await page.context().setOffline(true); await page.getByRole('button', { name: 'Press' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Nothing was sent' })).toBeVisible(); await expect(page.getByLabel('Note', { exact: true })).toHaveValue('words he typed'); expect(posts).toEqual([]);
  await page.context().setOffline(false); await page.getByRole('button', { name: 'Press' }).click(); await expect.poll(() => posts.length).toBe(1); await page.waitForTimeout(500);
  expect(posts).toHaveLength(1); expect(posts[0]).toContain('go=1');
});
