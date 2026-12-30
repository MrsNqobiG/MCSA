import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** MD-10 (L1154): from a report to a warning, twice, the second time with no scripts; the man reads it and his post stays. Synthetic only. */
const post = (page: Page, url: string, data: unknown) => page.evaluate(async ([u, d]) => { const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }); return { status: r.status, json: await r.json().catch(() => ({})) }; }, [url, data] as const);
test('a moderator warns a man, and the next one sees it', async ({ browser, request }) => {
  test.slow();
  expect((await request.get('/moderate/member/00000000-0000-4000-8000-000000000000')).status()).toBe(403);
  const mctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), mod = await mctx.newPage();
  test.skip(!(await signInAsDemoModerator(mod)), 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const tag = () => Math.random().toString(36).slice(2, 8), man = 'warned_' + tag(), ctx = await browser.newContext(), page = await ctx.newPage(); await page.goto('/');
  const join = async (handle: string, p = page) => expect((await post(p, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  await join(man); const ids: string[] = [];
  for (const n of ['one', 'two']) ids.push(String((await post(page, '/api/posts', { roomId: 'father', body: `synthetic warning post ${n}` })).json.postId));
  const other = await (await browser.newContext()).newPage(); await other.goto('/'); await join('w_rep_' + tag(), other);
  for (const ref of ids) expect((await post(other, '/api/reports', { kind: 'post', ref, reason: 'synthetic' })).status).toBe(200);

  const open = async (p: Page) => { await p.goto('/moderate?why=e2e%20warning'); await p.getByRole('link', { name: `Warn him, or see what was decided before: ${man}` }).first().click(); };
  await open(mod); await mod.waitForURL('**/moderate/member/*'); await expect(mod.getByRole('heading', { level: 1 })).toHaveText(man); await expect(mod.locator('main')).toContainText('This is the first time.');
  await mod.keyboard.press('Tab'); await expect(mod.locator(':focus')).toHaveAttribute('href', '/help');
  await mod.getByLabel('The rule it broke').selectOption('other'); await mod.getByLabel('Your note for the team').fill('first one'); await mod.getByRole('button', { name: 'Send the warning' }).click();
  await expect(mod.getByRole('alert')).toContainText('needs a line he will read'); await expect(mod.getByLabel('Your note for the team')).toHaveValue('first one');
  await mod.getByLabel('The rule it broke').selectOption('shaming'); await mod.getByLabel('A line to him').fill('Leave his family out of it.'); await expect(mod.locator('.reads')).toContainText('Leave his family out of it.');
  for (const dark of [false, true]) {
    await mod.evaluate((d) => document.documentElement.toggleAttribute('data-theme', d) && document.documentElement.setAttribute('data-theme', 'dark'), dark); await settled(mod);
    expect(await mod.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page: mod }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await mod.getByRole('button', { name: 'Send the warning' }).click(); await expect(mod.getByRole('status')).toContainText('What he wrote stays up');

  const actx = await browser.newContext(), admin = await actx.newPage(); test.skip(!(await signInAsSyntheticAdmin(admin)), 'NO admin sign-in — the second half DID NOT RUN');
  const off = await (await browser.newContext({ viewport: { width: 360, height: 740 }, javaScriptEnabled: false, storageState: { cookies: await actx.cookies(), origins: [] } })).newPage();
  await open(off); await expect(off.locator('main li')).toHaveCount(1); await expect(off.locator('main li')).toContainText('Warned about a post in Fatherhood');
  if (process.env.SHOT) await off.screenshot({ path: process.env.SHOT + '/member.png', fullPage: true });
  const url = off.url(); await off.getByLabel('The rule it broke').selectOption('wrong_room'); await off.getByLabel('Your note for the team').fill('second one'); await off.getByRole('button', { name: 'Send the warning' }).click();
  await expect(off.getByRole('heading', { level: 1 })).toHaveText('Warning sent'); expect((await off.goto(url))!.status()).toBe(404); // closed with its report

  await page.goto('/messages/notices'); await expect(page.locator('[data-notice="warning"]')).toHaveCount(2); await expect(page.locator('main')).toContainText('stays up, and nothing else changed for you');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/warned.png', fullPage: true });
  await page.locator('[data-notice="warning"]', { hasText: 'Leave his family out of it.' }).or(page.locator('[data-notice="warning"]').last()).first().getByRole('link').click();
  await expect(page.locator('main')).toContainText(/It insulted or shamed another man|It did not fit/); await expect(page.locator('main')).not.toContainText(/first one|second one/); // never the team's note
});
