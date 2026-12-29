import { test, expect, type Page, type Browser } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';

/**
 * F2 (N96, MJ-17, N97, N102, N103, A15): each main action is done on the page by one man and read back on another man's
 * phone, from the server. "A page that merely renders is not proof" (operator).
 */
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
async function man(browser: Browser, baseURL: string) {
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await page.goto('/help');
  const handle = 'wl_' + Math.random().toString(36).slice(2, 10);
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  return { page, handle, ctx };
}
/** there is no page that pairs a man with a grootman yet (the operator has not approved that design), so the pairing is written here */
async function pair(grootman: string, member: string) {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await db.connect();
  try {
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [member, grootman]);
  } finally { await db.end(); }
}
test.beforeEach(async ({ request }) => {
  const health = await (await request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
});

test('he posts a win; another man backs it and starts a Plan from it; only the author sees the counts', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const words = 'Phone in another room, ' + a.handle;
  await a.page.goto('/?screen=home');
  await a.page.getByRole('link', { name: 'Wins wall' }).click();
  await a.page.locator('[data-action="n96.shareWin"]').click();
  await a.page.getByRole('button', { name: 'Post', exact: true }).click();
  await expect(a.page.getByText('Write your win first.')).toBeVisible();
  await expect(a.page.getByText('Pick what it is about.')).toBeVisible();
  await a.page.getByLabel('Your win').fill(words);
  await a.page.getByRole('button', { name: 'Steady habits' }).click();
  await a.page.getByRole('switch').click();
  await expect(a.page.getByRole('switch'), 'F451: the tap reached the page').toBeChecked();
  await a.page.getByRole('button', { name: 'Post', exact: true }).click();
  await expect(a.page).toHaveURL(/\/wins$/);
  await expect(a.page.locator('[data-win]', { hasText: words })).toContainText('You · Steady habits');

  await b.page.goto('/wins');
  const his = b.page.locator('[data-win]', { hasText: words });
  await his.locator('[data-action="n96.respect"]').click();
  await expect(his.locator('[data-action="n96.respect"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(his.locator('[data-counts]')).toHaveCount(0);
  await b.page.getByRole('button', { name: 'Fatherhood' }).click();
  await expect(b.page.locator('main[data-state="ok"]')).toBeVisible();
  await expect(his).toHaveCount(0);
  await b.page.getByRole('button', { name: 'Steady habits' }).click();
  await his.locator('[data-action="n96.try"]').click();
  await expect(b.page).toHaveURL(/\/better-man\/plans\/new$/); // the words are not in the address
  await expect(b.page.locator('#pn-title')).toHaveValue(words);

  await a.page.reload();
  await expect(a.page.locator('[data-win]', { hasText: words }).locator('[data-counts="own"]')).toContainText('1 Respect · 0 Solidarity');
  await expect(a.page.locator('[data-win]', { hasText: words }).locator('[data-tried]')).toContainText('1 man is trying it');
  await a.ctx.close(); await b.ctx.close();
});

test('he asks; another man answers; he marks it helpful and the other man sees that, and is told', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!), c = await man(browser, baseURL!);
  const words = 'How did you save, ' + a.handle + '?';
  await a.page.goto('/pass-it-down');
  await a.page.getByLabel('Ask: how did you').fill(words);
  await a.page.getByRole('button', { name: 'Post question' }).click();
  const q = (p: Page) => p.locator('[data-question]', { hasText: words });
  await expect(q(a.page)).toContainText('No answers yet.');

  await b.page.goto('/pass-it-down');
  await q(b.page).locator('[data-action="n97.answer"]').click();
  await b.page.getByLabel('Your answer').fill('A little every Friday');
  await b.page.getByRole('button', { name: 'Post answer' }).click();
  await expect(q(b.page)).toContainText('A little every Friday');

  await a.page.reload();
  await expect(q(a.page)).toContainText(b.handle);
  await q(a.page).locator('[data-action="n97.helpful"]').click();
  await expect(q(a.page).locator('[data-action="n97.helpful"]')).toHaveAttribute('aria-pressed', 'true');
  await a.page.reload();
  await expect(q(a.page).locator('[data-action="n97.helpful"]')).toHaveAttribute('aria-pressed', 'true');
  await b.page.reload();
  await expect(q(b.page)).toContainText('He says this helped him.');
  await c.page.goto('/pass-it-down');
  await expect(q(c.page)).toContainText('A little every Friday');
  await expect(q(c.page)).not.toContainText('helped him');
  await expect(c.page.locator('[data-action="n97.helpful"]')).toHaveCount(0);
  await expect.poll(async () => JSON.stringify((await send(b.page, 'GET', '/api/notifications')).body)).toContain('your answer helped him');
  for (const m of [a, b, c]) await m.ctx.close();
});

test('a shoutout: sent, private, shown on his profile, then on the wall, then taken back', async ({ browser, baseURL }) => {
  const g = await man(browser, baseURL!), m = await man(browser, baseURL!), c = await man(browser, baseURL!);
  await m.page.goto('/shoutouts/new');
  await expect(m.page.locator('[data-nobody]')).toBeVisible();
  await pair(g.handle, m.handle);
  await g.page.goto('/shoutouts/new');
  await expect(g.page.locator('[data-reason][aria-pressed="true"]')).toHaveCount(0); // none picked for him
  await g.page.getByLabel('Or any man, by handle').fill('nobody_here_at_all');
  await g.page.getByLabel('Your shoutout').fill('You showed up, ' + m.handle);
  await g.page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(g.page.getByRole('alert')).toContainText("You can't send a shoutout to nobody_here_at_all");
  await g.page.getByRole('button', { name: m.handle }).click();
  await g.page.locator('[data-reason="Showed up"]').click();
  await g.page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(g.page.locator('[data-sent]')).toContainText('You showed up, ' + m.handle);

  await m.page.goto('/?screen=profile');
  await m.page.getByRole('link', { name: /Your shoutouts/ }).click();
  const got = m.page.locator('[data-shoutout]');
  await expect(got).toHaveAttribute('data-shown-on', 'private');
  const seenBy = async () => {
    const wall = JSON.stringify((await send(c.page, 'GET', '/api/wins')).body.shoutouts), profile = JSON.stringify((await send(c.page, 'GET', '/api/members/' + m.handle)).body);
    return [wall.includes(m.handle), profile.includes('You showed up')];
  };
  expect(await seenBy()).toEqual([false, false]);
  await got.getByRole('button', { name: 'Show on my profile' }).click();
  await expect(got).toHaveAttribute('data-shown-on', 'profile');
  expect(await seenBy()).toEqual([false, true]);
  await got.getByRole('button', { name: 'Show on the Wins wall' }).click();
  await expect(got).toHaveAttribute('data-shown-on', 'wall');
  await m.page.reload();
  await expect(got).toHaveAttribute('data-shown-on', 'wall');
  await c.page.goto('/wins');
  await expect(c.page.locator('[data-shoutout]', { hasText: m.handle }).first()).toContainText('You showed up');

  await g.page.getByRole('button', { name: 'Take it back' }).click();
  await g.page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(g.page.locator('[data-sent]')).toHaveCount(0);
  await m.page.reload();
  await expect(m.page.getByText('No shoutouts yet.')).toBeVisible();
  expect(await seenBy()).toEqual([false, false]);
  for (const x of [g, m, c]) await x.ctx.close();
});

test('when the server does not answer, it says so and his words stay', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/wins/new');
  await a.page.getByLabel('Your win').fill('keep these words');
  await a.page.getByRole('button', { name: 'Fatherhood' }).click();
  await a.page.route('**/api/wins', (r) => r.abort());
  await a.page.getByRole('button', { name: 'Post', exact: true }).click();
  await expect(a.page.getByRole('alert')).toContainText("didn't answer");
  await expect(a.page.getByLabel('Your win')).toHaveValue('keep these words');
  await a.page.goto('/wins');
  await expect(a.page.locator('[data-page-state="error"]')).toBeVisible();
  await a.page.unroute('**/api/wins');
  await a.page.getByRole('button', { name: 'Try again' }).click();
  await expect(a.page.locator('main[data-state="ok"]')).toBeVisible();
  await a.ctx.close();
});

test('each page at 320 px, signed out and in, light and dark, large text: nothing cut off, axe clean, help first', async ({ browser, baseURL, page }) => {
  test.setTimeout(90_000);
  const paths = ['/wins', '/wins/new', '/pass-it-down', '/shoutouts', '/shoutouts/new'];
  const a = await man(browser, baseURL!), g = await man(browser, baseURL!);
  await pair(g.handle, a.handle);
  const long = 'x'.repeat(90) + ' long words';
  await send(a.page, 'POST', '/api/wins', { body: long, theme: 'Fatherhood', othersCanTry: true });
  const q = await send(g.page, 'POST', '/api/pass-it-down', { body: long });
  await send(a.page, 'POST', '/api/posts', { roomId: 'pass-it-down', body: long, parentId: q.body.postId });
  await send(g.page, 'POST', '/api/shoutouts', { to: a.handle, line: long });
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of paths.filter((p) => p !== '/wins/new')) { // Post a win asks nothing of the server until he posts
    await page.goto(path);
    await expect(page.locator('[data-page-state="signed_out"]'), path).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id), path).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }
  await a.page.setViewportSize({ width: 320, height: 640 });
  for (const scheme of ['light', 'dark']) for (const path of paths) {
    await a.page.evaluate((t) => localStorage.setItem('mcsa.theme.v1', t), scheme);
    await a.page.goto(path);
    if (path !== '/wins/new') await expect(a.page.locator('main[data-state="ok"]')).toBeVisible();
    await a.page.keyboard.press('Tab');
    await expect(a.page.locator(':focus')).toHaveAttribute('href', '/help');
    const axe = await new AxeBuilder({ page: a.page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`), scheme + path).toEqual([]);
    for (const text of ['1', '1.6']) {
      await a.page.evaluate((t) => document.documentElement.style.setProperty('--access-text', t), text);
      expect(await a.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), scheme + path + text).toBeLessThanOrEqual(0);
    }
  }
  await a.ctx.close(); await g.ctx.close();
});
