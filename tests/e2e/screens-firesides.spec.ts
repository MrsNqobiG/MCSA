import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page, type Browser } from '@playwright/test';
import { BASE } from './base';

/** L613 (N7): a man asks for a Fireside from the rooms list and sees it waiting. The decision is a staff page (/moderate). */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

async function newMan(browser: Browser) {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'fq_' + Math.random().toString(36).slice(2, 10);
  expect((await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  return { ctx, page, handle };
}

test('Start a Fireside: the request is sent and shows as waiting', async ({ browser }) => {
  const m = await newMan(browser);
  await m.page.goto('/?screen=rooms');
  const start = m.page.getByRole('link', { name: 'Start a Fireside' });
  expect((await start.boundingBox())!.width).toBeGreaterThan(200); // the operator: "tiny and squashed" (the old START ONE pill)
  await start.click();
  const panel = m.page.locator('main[data-screen-code="N7"]');
  const name = 'Night Shift ' + Math.random().toString(36).slice(2, 5);
  await panel.getByLabel('Fireside name').fill(name);
  await panel.getByLabel('What is this Fireside for?').fill('For men who work nights.');
  await m.page.locator('select[name="language"]').selectOption('English');
  await panel.getByRole('button', { name: 'Send request' }).click();
  await expect(panel.locator('[data-request-status="pending"]')).toBeVisible();
  await m.page.reload();
  await expect(panel.getByRole('listitem').filter({ hasText: name })).toContainText('Waiting for an answer');
  await m.ctx.close();
});

test('a room\'s rules and this week\'s Fireside come from the server; house rules before the moderator writes his own', async ({ browser }) => {
  const m = await newMan(browser);
  const about = await call(m.page, '/api/rooms/money/about');
  expect(about.status).toBe(200);
  expect(about.json.rules.length).toBeGreaterThan(0);
  expect((await call(m.page, '/api/rooms/fs-lgbtq/about')).status).toBe(404); // a private Fireside: members only
  expect((await call(m.page, '/api/rooms/bmj/about')).status).toBe(404); // the sensitive room: members only
  expect((await call(m.page, '/api/rooms/join', { roomId: 'bmj' })).status).toBe(200);
  expect((await call(m.page, '/api/rooms/bmj/about')).status).toBe(200); // a member reads it
  await m.ctx.close();
});

test('L621: a moderator approves a request on /moderate: the queue stays open, the decision is confirmed, the room opens', async ({ browser }) => {
  const { signInAsDemoModerator } = await import('./targets');
  const m = await newMan(browser);
  const name = 'Early Risers ' + Math.random().toString(36).slice(2, 5);
  expect((await call(m.page, '/api/firesides/requests', { name, purpose: 'For men up before dawn.', language: 'English' })).status).toBe(200);
  const mctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true });
  const mod = await mctx.newPage();
  test.skip(!(await signInAsDemoModerator(mod)), 'NO SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  await mod.goto('/moderate?why=e2e%20fireside%20request');
  const item = mod.locator('article.item', { hasText: name });
  await item.locator('input[name="moderator"]').fill('Mod_demo');
  await item.locator('input[name="note"]').fill('Clear purpose; opening it.');
  await item.locator('input[name="description"]').fill('For men up before dawn.');
  await item.getByRole('button', { name: 'Approve and open ' + name }).click();
  await expect(mod.getByRole('status').first()).toContainText('Fireside request approved');
  await expect(mod.locator('body')).not.toContainText('Why are you opening this queue?'); // the reason was kept
  await expect(mod.locator('article.item', { hasText: name }).getByRole('heading', { name })).toBeVisible(); // now under "Rooms you hold"
  const mine = (await call(m.page, '/api/firesides/requests')).json.requests as { name: string; status: string }[];
  expect(mine.find((q) => q.name === name)?.status).toBe('approved');
  expect(((await call(m.page, '/api/rooms/community')).json.rooms as { name: string }[]).some((r) => r.name === name)).toBe(true);
  // F10: his own page says so and leads into it
  await m.page.goto('/firesides/request');
  await m.page.getByRole('listitem').filter({ hasText: 'it is open' }).getByRole('link', { name }).click();
  await expect(m.page.locator('[data-screen-label="A10 Room"]')).toContainText(name);
  // security review (11 Nov): the room list is for signed-in men only
  const anon = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true });
  expect((await anon.request.get('/api/rooms/community')).status()).toBe(401);
  await anon.close();
  await mctx.close(); await m.ctx.close();
});

test('N60: a moderator asks for changes; the man reads why, changes it on a small dark screen, and it is back in the queue once', async ({ browser }) => {
  const { signInAsDemoModerator } = await import('./targets');
  const m = await newMan(browser), tag = Math.random().toString(36).slice(2, 5), name = 'Night Dads ' + tag;
  expect((await call(m.page, '/api/firesides/requests', { name, purpose: 'For some of the men.', language: 'English' })).status).toBe(200);
  const mctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true }), mod = await mctx.newPage();
  test.skip(!(await signInAsDemoModerator(mod)), 'NO SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  await mod.goto('/moderate?why=e2e%20fireside%20changes');
  const item = mod.locator('article.item').filter({ hasText: name });
  await item.locator('input[name="note"]').fill('Which men is it for?'); await item.getByRole('button', { name: 'Ask for changes to ' + name }).click();
  await expect(mod.getByRole('status').first()).toContainText('Changes asked for'); await expect(item).toHaveCount(0);

  await m.page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await m.page.setViewportSize({ width: 320, height: 640 }); await m.page.goto('/firesides/request');
  const row = m.page.getByRole('listitem').filter({ hasText: name });
  await expect(row).toContainText('Change something first'); await expect(row).toContainText('Which men is it for?');
  await row.getByRole('link', { name: 'Change ' + name }).click();
  await expect(m.page.getByRole('heading', { level: 1, name: 'Change your request' })).toBeVisible(); await expect(m.page.getByRole('note').filter({ hasText: 'Which men is it for?' })).toBeVisible();
  await expect(m.page.getByLabel('Fireside name')).toHaveValue(name); await m.page.getByLabel('What is this Fireside for?').fill('For new dads who work nights.');
  expect(await m.page.evaluate(() => getComputedStyle(document.querySelector('main h1')!).color.match(/\d+/g)!.slice(0, 3).every((n) => Number(n) > 150))).toBe(true); // light words: it really is the dark one
  expect((await new AxeBuilder({ page: m.page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  expect(await m.page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await m.page.getByRole('button', { name: 'Send it again' }).click(); await expect(m.page.locator('[data-request-status="pending"]')).toBeVisible();
  await m.page.goto('/firesides/request'); await expect(row).toHaveCount(1); await expect(row).toContainText('Waiting for an answer');
  await mod.goto('/moderate?why=e2e%20fireside%20changes'); await expect(item).toContainText('For new dads who work nights.'); await expect(item).toContainText('You asked for: Which men is it for?');
  // an address that is not a request of his to change says so, and gives him the ordinary form
  await m.page.goto('/firesides/request?change=00000000-0000-4000-8000-000000000000'); await expect(m.page.getByRole('status').filter({ hasText: 'not waiting for changes' })).toBeVisible();
  await mctx.close(); await m.ctx.close();
});
