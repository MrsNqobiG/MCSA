import { test, expect, type Page, type Browser } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { enrolMfaIfAsked, signInAsDemoModerator, submitForm } from './targets';

/**
 * F5 (MS-18..MS-21, MS-24, MJ-06, N56): a moderator removes a post and pauses the man in that room; he reads why, asks for a
 * second look, and a DIFFERENT moderator changes it, so his post is really back. Every step is read from the server.
 */
const PASS = 'correct horse battery';
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
async function man(browser: Browser, baseURL: string) {
  const page = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
  await page.goto('/help');
  const handle = 'nt_' + Math.random().toString(36).slice(2, 10);
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  return { page, handle };
}
/** a second, different moderator: a synthetic man given the role, with his own second factor */
async function secondModerator(browser: Browser, baseURL: string): Promise<Page> {
  const { page, handle } = await man(browser, baseURL);
  const { default: pg } = await import('pg');
  const c = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
  await c.connect();
  try {
    await c.query(`UPDATE operational.accounts SET role = 'moderator' WHERE handle = $1`, [handle]);
    await c.query(`DELETE FROM operational.sessions WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [handle]);
  } finally { await c.end(); }
  await page.context().clearCookies();
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill(handle);
  await page.locator('input[name="passphrase"]').fill(PASS);
  await submitForm(page, page.locator('form button').first());
  await page.goto('/moderate');
  await enrolMfaIfAsked(page);
  return page;
}
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url() + ' overflows at 320 px').toBe(true);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${page.url()} ${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
};

test('removed and paused: he is told why, asks for a second look, and another moderator puts it right', async ({ browser, baseURL, request }) => {
  test.setTimeout(150_000);
  const health = await (await request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE || !process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this leg DID NOT RUN');
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const words = 'synthetic words by ' + a.handle;
  const id = (await send(a.page, 'POST', '/api/posts', { roomId: 'father', body: words })).body.postId as string;
  expect((await send(b.page, 'POST', '/api/reports', { kind: 'post', ref: id, reason: 'rude' })).status).toBe(200);

  const first = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage();
  expect(await signInAsDemoModerator(first, { fresh: true })).toBe(true);
  await first.goto('/moderate?why=e2e');
  const item = first.locator('article.item', { hasText: words });
  const preview = item.locator('[data-notice-preview]'); await expect(preview).toContainText('Pick the rule to see it.'); // F193 (MD-09)
  await item.locator('input[name="note"]').fill('staff only words');
  await item.locator('select[name="rule"]').selectOption('shaming');
  await item.locator('input[name="toHim"]').fill('You can write it again without the insult.');
  await item.locator('select[name="timeout"]').selectOption('72');
  await expect(preview).toContainText("A moderator removed your post in "); await expect(preview).toContainText('It insulted or shamed another man. You can write it again without the insult. It ends after 3 days.'); await expect(preview).not.toContainText('staff only words');
  await first.setViewportSize({ width: 320, height: 640 }); expect(await first.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); const [told, paused] = await preview.locator('.his').allTextContents();
  await item.locator('button[value="removed"]').click();
  await expect(first.locator('body')).toContainText('Recorded: removed');

  // from the notification: the reason it came, then the notice
  await a.page.goto('/?screen=notifs');
  const line = a.page.locator('.item', { hasText: 'A moderator made a decision' });
  await line.getByRole('link', { name: 'Why am I seeing this?' }).click();
  await expect(a.page.locator('main[data-screen-code="MS-24"]')).toHaveAttribute('data-source', 'staff_notice');
  await clean(a.page);
  await a.page.goto('/?screen=notifs');
  await line.locator('[data-notif-open]').click();
  const list = a.page.locator('main[data-screen-code="MS-18"]');
  await expect(list.locator('[data-notice]')).toHaveCount(2);
  await clean(a.page);
  await list.locator('[data-notice="removal"] a').click();
  const one = a.page.locator('main[data-screen-code="MS-19"]');
  await expect(one).toContainText(words);
  await expect(one).toContainText('It insulted or shamed another man. You can write it again without the insult.');
  // F193: word for word what the moderator was shown
  const said = (await one.locator('dd').allTextContents()).map((x) => x.trim()); expect(told).toBe(`${said[0]} ${said[2]}`); expect(paused).toContain(said[2]);
  await expect(one).not.toContainText(/staff only words|Mod_demo/);
  await clean(a.page);
  // another man can't open it
  await b.page.goto(new URL(a.page.url()).pathname + new URL(a.page.url()).search);
  await expect(b.page.locator('main')).toHaveAttribute('data-state', 'not_found');

  // the pause: this room only
  expect((await send(a.page, 'POST', '/api/posts', { roomId: 'father', body: 'again' })).body).toMatchObject({ ok: false, reason: 'paused', helpUrl: '/help' });
  expect((await send(a.page, 'POST', '/api/posts', { roomId: 'growth', body: 'elsewhere' })).status).toBe(200);

  await one.getByRole('link', { name: 'Ask for a second look' }).click();
  const ask = a.page.locator('main[data-screen-code="MS-20"]');
  await ask.getByRole('button', { name: 'My words were misunderstood' }).click();
  await ask.getByLabel(/Anything else/).fill('we are friends');
  await clean(a.page);
  await ask.getByRole('button', { name: 'Send' }).click();
  const out = a.page.locator('main[data-screen-code="MS-21"]');
  await expect(out).toHaveAttribute('data-outcome', 'waiting');
  await clean(a.page);
  await a.page.goto('/firesides/timeout?room=father');
  await expect(a.page.locator('main[data-screen-code="MJ-06"]')).toHaveAttribute('data-paused', '1');
  await clean(a.page);

  // the moderator who decided can't answer it
  await first.goto('/moderate?why=e2e');
  await expect(first.locator('[data-waiting-another]')).toBeVisible();
  await expect(first.locator('[data-look]', { hasText: a.handle })).toHaveCount(0);

  const second = await secondModerator(browser, baseURL!);
  await second.goto('/moderate?why=e2e');
  const look = second.locator('[data-look]', { hasText: a.handle });
  await expect(look).toContainText('we are friends');
  await look.locator('input[name="reason"]').fill('It was a joke between friends.');
  await look.locator('button[value="changed"]').click();
  await expect(second.locator('body')).toContainText('Decision changed');

  await a.page.goto('/messages/notices');
  await a.page.locator('[data-notice="removal"] a').click();
  await a.page.getByRole('link', { name: 'See the second look' }).click();
  await expect(out).toHaveAttribute('data-outcome', 'changed');
  await expect(out).toContainText('It was a joke between friends.');
  await b.page.goto('/posts/' + id);
  await expect(b.page.locator('main .body').first()).toHaveText(words);
});
