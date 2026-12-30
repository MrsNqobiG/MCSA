import { test, expect, type Page } from '@playwright/test';
import { signInAsDemoModerator } from './targets';

/**
 * M6 — the report control as a man meets it, and the enforcement queue as a moderator does.
 * A visible button on a real post (never a gesture), a plain confirmation, and nothing about
 * routing; then Mod_demo removes it and it is gone from the feed while the distress queue is
 * untouched. Needs the database (CI). Mod_demo's passphrase comes from SEED_MOD_PASSPHRASE.
 */
const MOD_PASS = process.env.SEED_MOD_PASSPHRASE ?? '';
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => {
  const r = await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  return { status: r.status, json: await r.json() };
}, [path, body] as const);

test('a man reports a post with a button; the moderator removes it; the distress queue never sees it', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !MOD_PASS, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');

  // a second man writes the post; the first reports it
  await page.goto('/');
  const author = 'rep_author_' + Math.random().toString(36).slice(2, 8);
  const body = 'synthetic post for the report test ' + Math.random().toString(36).slice(2, 8);
  expect((await post(page, '/api/auth/signup', { handle: author, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  const made = await post(page, '/api/posts', { roomId: 'father', body });
  expect(made.status).toBe(200);
  await post(page, '/api/auth/signout', {});

  const reporter = 'rep_man_' + Math.random().toString(36).slice(2, 8);
  expect((await post(page, '/api/auth/signup', { handle: reporter, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  await page.goto('/?screen=home');
  const card = page.locator('.phone', { hasText: body });
  await expect(card).toBeVisible();
  // the control is a BUTTON with visible text, inside the post's own action row (E4)
  // L77: HIS post's Report button, found by the post's text — never "the first post" (another test's post can be newer)
  const btn = page.locator('[data-action="p.open"]', { hasText: body }).locator('xpath=..').locator('[data-action="p.report"]');
  await expect(btn).toHaveText('Report');
  await btn.click();
  await expect(page.locator('[data-host-screen="report"]')).toContainText('Room moderators see reports, not rooms.');
  await page.locator('[data-host-screen="report"] input').fill('synthetic reason');
  // F46: the panel covers the tab bar, so it has its own way to Help, and his words are there when he comes back
  await page.locator('.help-badge').click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(page.locator('[data-host-screen="report"]')).toHaveCount(0);
  await page.locator('.phone [data-action="back"]').first().click(); await expect(page.locator('[data-host-screen="report"] input')).toHaveValue('synthetic reason');
  await expect(page.locator('[data-action="goHelp"].help-badge')).toHaveCount(1);
  await page.locator('[data-host-screen="report"] button.primary').click();
  await expect(page.locator('[data-host-screen="report"]')).toContainText('Received.');
  await page.locator('.help-badge').click(); await page.locator('.phone [data-action="back"]').first().click(); await expect(page.locator('[data-host-screen="report"]')).toContainText('Received.'); // what came of it is still there
  // nothing about a queue, a category or a tier reaches him
  await expect(page.locator('[data-host-screen="report"]')).not.toContainText(/queue|categor|tier|flag/i);
  await ctx.close();

  // the moderator, through the real sign-in form
  const mctx = await browser.newContext();
  const mod = await mctx.newPage();
  expect(await signInAsDemoModerator(mod, { fresh: true })).toBe(true); // through the real form, then the second factor (M3.4)
  await mod.goto('/moderate?why=e2e%20report%20test');
  const item = mod.locator('article.item', { hasText: body });
  await expect(item).toBeVisible();
  await expect(item).toContainText('synthetic reason');
  await expect(item).not.toContainText(reporter); // the reporter is never shown
  await item.locator('input[name="note"]').fill('synthetic removal');
  await item.locator('button[value="removed"]').click(); // F5: no rule picked, so nothing is removed yet
  await expect(mod.locator('body')).toContainText('To remove something, pick the rule');
  await item.locator('input[name="note"]').fill('synthetic removal');
  await item.locator('select[name="rule"]').selectOption('selling');
  await item.locator('button[value="removed"]').click();
  await expect(mod.locator('body')).toContainText('Recorded: removed');
  await expect(mod.locator('article.item', { hasText: body })).toHaveCount(0);
  // the distress queue is a different table: the reported post is not there
  await mod.goto('/review?why=e2e%20report%20test');
  await expect(mod.locator('body')).not.toContainText(body);
  await mctx.close();

  // and it is gone from the feed
  const vctx = await browser.newContext();
  const v = await vctx.newPage();
  await v.goto('/');
  const viewer = 'rep_view_' + Math.random().toString(36).slice(2, 8);
  await post(v, '/api/auth/signup', { handle: viewer, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  const feed = await (await v.request.get('/api/feed')).json();
  expect(JSON.stringify(feed)).not.toContain(body);
  await vctx.close();
});

test('every message in a room and every post on the feed carries a Report BUTTON, and there is no long-press handler', async ({ page }) => {
  await page.goto('/?screen=room');
  expect(await page.locator('[data-action="m.report"]').count()).toBeGreaterThan(0);
  await page.goto('/?screen=home');
  expect(await page.locator('[data-action="p.report"]').count()).toBeGreaterThan(0);
  expect(await page.evaluate(() => [...document.querySelectorAll('*')].some((el) => ['onpointerdown', 'ontouchstart', 'oncontextmenu'].some((h) => (el as HTMLElement).getAttribute(h) !== null)))).toBe(false);
  // demo content explains itself instead of filing anything
  await page.locator('[data-action="p.report"]').first().click();
  await expect(page.locator('[data-host-screen="report"]')).toContainText(/demo content|Sign in/i);
});

// L732: two reports about the same kind of thing gave two AI-suggestion regions the same name, so a moderator moving by
// landmark could not tell them apart (axe landmark-unique; it showed only once two posts were waiting).
test('two reported posts: each AI-suggestion region has its own name', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !MOD_PASS, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  await page.goto('/');
  const join = async () => expect((await post(page, '/api/auth/signup', { handle: 'rep_two_' + Math.random().toString(36).slice(2, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  await join();
  const made = [];
  for (const n of ['one', 'two']) made.push(await post(page, '/api/posts', { roomId: 'father', body: `synthetic post ${n} ` + Math.random().toString(36).slice(2, 8) }));
  await post(page, '/api/auth/signout', {});
  await join();
  for (const m of made) expect((await post(page, '/api/reports', { kind: 'post', ref: String(m.json.postId) })).status).toBe(200);
  await ctx.close();

  const mctx = await browser.newContext();
  const mod = await mctx.newPage();
  expect(await signInAsDemoModerator(mod)).toBe(true);
  await mod.goto('/moderate?why=e2e%20landmark%20names');
  const names = await mod.locator('section.ai').evaluateAll((els) => els.map((el) => (el.getAttribute('aria-labelledby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent?.trim()).join(' ')));
  expect(names.length).toBeGreaterThanOrEqual(2);
  expect(new Set(names).size, names.join(' | ')).toBe(names.length);
  await mctx.close();
});
