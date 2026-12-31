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

test('Start a Fireside, and no answer ever comes: after 15 seconds he is told, his words stay, and he can send again', async ({ browser }) => {
  const m = await newMan(browser); await m.page.clock.install(); await m.page.goto('/firesides/request'); const panel = m.page.locator('main[data-screen-code="N7"]'), name = 'Night Shift ' + Math.random().toString(36).slice(2, 5), send = panel.getByRole('button', { name: /^send/i });
  await panel.getByLabel('Fireside name').fill(name); await panel.locator('[name="purpose"]').fill('Synthetic words about a night shift.'); await m.page.locator('select[name="language"]').selectOption('English');
  let asked = 0; await m.page.route('**/firesides/request*', (r) => { if (r.request().method() !== 'POST') return r.continue(); asked++; }); await send.click(); await expect.poll(() => asked).toBe(1);
  await m.page.clock.runFor(14_000); await expect(panel).not.toContainText("We can't tell if that was saved."); await m.page.clock.runFor(1500); await expect(panel).toContainText("We can't tell if that was saved."); await expect(panel.getByRole('button', { name: 'Check now' })).toBeInViewport();
  await expect(panel.getByLabel('Fireside name')).toHaveValue(name); await expect(panel.locator('[name="purpose"]')).toHaveValue('Synthetic words about a night shift.');
  await m.page.unroute('**/firesides/request*'); await expect(send).toBeEnabled(); await send.click(); await expect(m.page.locator('[data-request-status="pending"]')).toBeVisible(); await expect(panel).not.toContainText("We can't tell if that was saved."); await m.ctx.close();
});
test('Start a Fireside, and the answer is lost: "Check now" reads the page again and his words stay in it; sent after that, it counts', async ({ browser }) => {
  const m = await newMan(browser); await m.page.goto('/firesides/request'); const panel = m.page.locator('main[data-screen-code="N7"]'), name = 'Early Shift ' + Math.random().toString(36).slice(2, 5);
  await panel.getByLabel('Fireside name').fill(name); await panel.locator('[name="purpose"]').fill('Synthetic words about an early shift.');
  await m.page.locator('select[name="language"]').selectOption('English');
  await m.page.route('**/firesides/request*', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue())); await panel.getByRole('button', { name: /^send/i }).click();
  await expect(panel).toContainText("We can't tell if that was saved."); await panel.getByRole('button', { name: 'Check now' }).click(); await expect(panel).toContainText('Checked. What you see here is up to date.');
  await expect(panel.getByLabel('Fireside name')).toHaveValue(name); await expect(panel.locator('[name="purpose"]')).toHaveValue('Synthetic words about an early shift.');
  await m.page.unroute('**/firesides/request*'); await panel.getByRole('button', { name: /^send/i }).click(); await expect(m.page.locator('[data-request-status="pending"]')).toBeVisible(); await m.ctx.close();
});
