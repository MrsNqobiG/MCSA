import { test, expect, type Page } from '@playwright/test';

/**
 * U3 (UI audit 6 Dec, gap 4): A19 Inbox, A26 Notifications, A20 Conversation and A17 Saved never show a blank card or a
 * blank screen. An empty list says so in words, with the next step only when one exists; a filter that empties the list
 * offers "Show all". A20: Report and Block sit on their own row, equal, each a full 48px target, and the conversation sits
 * by the message box. Wording: config/copy-overrides.v0.json additions (COPY-UNREVIEWED).
 */
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  return page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle);
}

test('A26: a new member sees "All quiet", and an empty filter offers Show all', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  expect(await signup(page, 'es_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.goto('/?screen=notifs');
  const screen = page.locator('[data-screen-label="A26 Notifications"]');
  await expect(screen.locator('[data-empty]')).toHaveText(/All quiet for now\./, { timeout: 10000 });
  await expect(screen.locator('.lk-rows')).toHaveCount(0); // never an empty card
  await screen.getByRole('button', { name: 'Mentions' }).click();
  await expect(screen.locator('[data-empty]')).toContainText('Nothing under Mentions right now.');
  await screen.getByRole('button', { name: 'Show all' }).click();
  await expect(screen.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(screen.locator('[data-empty]')).toContainText('All quiet for now.');
});

test('A19: an open inbox with no conversations says so and points to a Fireside', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  expect(await signup(page, 'es_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  for (const body of ['one', 'two']) expect(await page.evaluate(async (b) => (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body: b }) })).status, body)).toBe(200); // the real unlock
  await page.goto('/messages');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(page.getByRole('status').filter({ hasText: 'No conversations yet.' })).toBeVisible();
  await expect(page.locator('.list')).toHaveCount(0); // never an empty card
  await page.getByRole('link', { name: 'Find a Fireside' }).click();
  await expect(page.locator('[data-screen-label^="A11"]')).toBeVisible();
});

test('A20: Report and Block share their own row as equal 48px buttons; the conversation sits by the message box', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto('/?screen=dm');
  const screen = page.locator('[data-screen-label="A20 DM conversation"]');
  await expect(screen.locator('[data-action="reportDm"]')).toBeVisible();
  // measured in one moment: between two readings a page still settling can move by a pixel
  const [report, block, name] = await screen.evaluate((el) => ['[data-action="reportDm"]', '[data-action="blockDm"]', '.nm'].map((q) => { const r = el.querySelector(q)?.getBoundingClientRect(); return r ? { y: r.y, width: r.width, height: r.height } : null; }));
  expect(report && block && name).toBeTruthy();
  expect(report!.height).toBeGreaterThanOrEqual(47.5); // 48 CSS px; sub-pixel layout can read 47.99
  expect(Math.abs(report!.y - block!.y)).toBeLessThan(1); // one row
  expect(Math.abs(report!.width - block!.width)).toBeLessThan(2); // equal
  expect(report!.y).toBeGreaterThan(name!.y + name!.height - 1); // under the name, not squeezed beside it
  await expect(screen.locator('[data-empty]')).toHaveCount(0); // the demo thread has messages
  const last = await screen.locator('.bub').last().boundingBox();
  const box = await screen.locator('.compose').boundingBox();
  expect(box!.y - (last!.y + last!.height)).toBeLessThan(140); // by the message box, not stranded at the top
});

test('A20 at 320px: Report and Block are both fully on screen, never pushed off or clipped', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/?screen=dm');
  const screen = page.locator('[data-screen-label="A20 DM conversation"]');
  await expect(screen.getByRole('button', { name: 'Report' })).toBeInViewport({ ratio: 1 });
  await expect(screen.locator('[data-action="blockDm"]')).toBeInViewport({ ratio: 1 });
});

/** N85 (F214): each list a new man opens says in words that it is empty, and gives him somewhere to go that opens. */
const LISTS = ['/?screen=home', '/?screen=notifs', '/?screen=saved', '/messages', '/messages/notices', '/bookings', '/profile/pros', '/profile/milestones', '/profile/awards', '/goals', '/better-man/plans', '/better-man/tasks/offer', '/cosign',
  '/firesides', '/crews', '/crews/browse', '/challenges', '/challenges/leaderboard', '/majita/new-brothers', '/shoutouts', '/pass-it-down', '/wins', '/ask-expert/mine', '/grootman', '/posts/held', '/settings/blocked', '/settings/waiting'];
test('N85: a new man never meets a blank list, and each has a way on that works', async ({ page }) => {
  test.setTimeout(180_000);
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  expect(await signup(page, 'es_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  // L964: slow on purpose, so the moment when the page knows him but his list is still on its way is always there
  for (const [u, ms] of [['**/api/me', 500], ['**/api/saved', 1000]] as const) await page.route(u, async (r) => { await new Promise((d) => setTimeout(d, ms)); await r.continue().catch(() => {}); });
  const wrong: string[] = [], hrefs = new Set<string>();
  for (const u of LISTS) {
    await page.goto(u);
    const main = page.locator('.phone, main').first();
    // L983: open crews are everyone's list, and other files leave crews there: then it says so by showing them. On an empty database it must say it in words
    const says = u === '/crews/browse' ? /\b(no|nobody|nothing|not|quiet|coming)\b|Read the charter/i : u === '/challenges/leaderboard' ? /\b(no|nobody|nothing|not|quiet|coming)\b|men never are\. Place/i : /\b(no|nobody|nothing|not|quiet|coming)\b/i; // L987: the board too: it is everyone's, and a finished challenge fills it
    // "No …", "Nothing …", "Nobody …", "You are not …", "quiet", "coming", "Not booked": said in words
    await expect(main, u).toContainText(says, { timeout: 12_000 });
    await expect(page.locator('.demo-chip'), `${u} says demo data over his own list`).toHaveCount(0); // once the page knows him: this sign-up skips the app's own form
    await expect(main.locator('[data-page-state="loading"], [data-state="loading"]'), u).toHaveCount(0, { timeout: 12_000 }); // L964: only now, since his own list starts to load when the page knows him
    await expect(main, u).toContainText(says, { timeout: 12_000 }); // and still in words, once it is there
    const out = await main.evaluate((m) => ({ links: [...m.querySelectorAll('a[href]')].filter((a) => (a as HTMLElement).offsetHeight > 0).map((a) => a.getAttribute('href')!).filter((h) => h.startsWith('/') && !h.startsWith('/help')), acts: m.querySelectorAll('[data-empty] button, button.lk-btn').length }));
    if (!out.links.length && !out.acts) wrong.push(`${u}: nowhere to go`);
    out.links.forEach((h) => hrefs.add(h));
  }
  for (const h of hrefs) { const s = (await page.request.get(h)).status(); if (s >= 400) wrong.push(`${h} answers ${s}`); }
  expect(wrong).toEqual([]);
  // the two that had none lead to the Firesides
  for (const u of ['/?screen=notifs', '/?screen=saved']) { await page.goto(u); await page.locator('[data-empty]').getByRole('button', { name: 'Find a Fireside' }).click(); await expect(page.locator('[data-screen-label^="A11"]')).toBeVisible(); }
  await page.goto('/firesides'); await page.getByRole('link', { name: 'See the open Firesides' }).click(); await expect(page.locator('[data-screen-label^="A11"]')).toBeVisible();
});
