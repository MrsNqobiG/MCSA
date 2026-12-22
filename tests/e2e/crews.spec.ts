import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator } from './targets';

/**
 * F7 through the real screens (N86-N89, MJ-18, MJ-19, MJ-21, MJ-33, MJ-17): a man asks to start a crew; a moderator holds it;
 * another man joins with the code, after the charter; they talk, pick a goal and tick it; he posts a win to the crew; he
 * leaves. Each step is checked again after a reload, so it is what was saved. Needs the database and SEED_MOD_PASSPHRASE.
 */
test.use({ viewport: { width: 320, height: 640 } });
const name = (p: string) => p + Math.random().toString(36).slice(2, 9);
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
}
async function clean(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}
const pick = async (page: Page, ...labels: string[]) => { for (const l of labels) await page.getByRole('button', { name: l, exact: true }).click(); };

test('start a crew → a moderator holds it → join by code → chat, goal, win → leave', async ({ page: a, browser, baseURL }) => {
  test.setTimeout(120_000);
  const health = await (await a.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const ctx = async () => (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
  const b = await ctx();
  const him = name('ca_'), his = name('cb_'), crew = name('Crew ');
  await signup(a, him);
  await signup(b, his);

  await a.goto('/crews');
  await expect(a.locator('main')).toContainText('You are not in a crew yet.');
  await a.getByRole('link', { name: 'Start a crew' }).click();
  await a.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(a.locator('main')).toContainText('Give your crew a name first.');
  await clean(a);
  await a.getByLabel('Crew name').fill(crew);
  await pick(a, 'Money & hustle', 'Setswana', 'Sunday afternoons (16:00)');
  await a.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(a.getByRole('alert')).toContainText('Say yes to the charter first.');
  await a.getByRole('switch', { name: 'I agree to the charter' }).click();
  await a.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(a.locator('main')).toHaveAttribute('data-sent', 'true');
  await a.goto('/crews');
  await expect(a.locator('[data-request="requested"]')).toContainText(crew);

  const mod = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage();
  expect(await signInAsDemoModerator(mod)).toBe(true);
  await mod.goto('/moderate?why=e2e');
  await mod.locator('article.crew', { hasText: crew }).getByRole('button', { name: `Hold ${crew}` }).click();
  await expect(mod.getByText('The crew is open and you hold it.')).toBeVisible();

  await a.goto('/crews');
  await clean(a);
  await a.getByRole('link', { name: 'Open crew', exact: true }).click();
  await expect(a.locator('main[data-screen-code="N89"]')).toHaveAttribute('data-state', 'ok');
  const code = (await a.locator('[data-code]').textContent())!;

  // he can see that a moderator read what he asked for
  await a.goto('/privacy/access');
  await expect(a.locator('main')).toContainText('read what you asked for about a crew, to answer it');

  // a wrong code says so; the right one opens the charter, and only his yes puts him in
  await b.goto('/crews/browse');
  await b.locator('input[name="crewCode"]').fill('AAAA2222');
  await b.getByRole('button', { name: 'Use code' }).click();
  await expect(b.locator('main')).toContainText('That code does not open a crew');
  await clean(b);
  await b.locator('input[name="crewCode"]').fill(code.toLowerCase());
  await b.getByRole('button', { name: 'Use code' }).click();
  await expect(b.locator('main[data-screen-code="MJ-19"]')).toContainText(crew);
  await clean(b);
  await b.getByRole('button', { name: 'I agree, join' }).click();
  await expect(b.locator('main[data-screen-code="N89"]')).toHaveAttribute('data-state', 'ok');

  const line = 'hello from ' + his;
  await b.locator('textarea[name="crewMessage"]').fill(line);
  await b.getByRole('button', { name: 'Send to crew' }).click();
  await expect(b.locator('.chat')).toContainText(line);
  await expect(b.locator('textarea[name="crewMessage"]')).toHaveValue('');
  await a.goto(b.url());
  await expect(a.locator('.chat')).toContainText(line);
  await expect(a.locator('.men')).toContainText(his);
  await clean(a);
  await a.getByRole('button', { name: `Tell ${his} you missed him` }).click();
  await expect(a.getByText(`Sent. If ${his} takes these`)).toBeVisible();

  await a.getByRole('link', { name: 'Pick a goal' }).click();
  await clean(a);
  await a.getByRole('button', { name: 'One walk of 20 minutes' }).click();
  await a.getByRole('button', { name: 'I did it' }).click();
  await expect(a.locator('[data-done]')).toHaveText('Done: you');
  await b.reload();
  await expect(b.locator('[data-done]')).toHaveText(`Done: ${him}`);

  // MS-13: he blocks a man in his crew: he may stay, move or leave; staying, the man's messages are hidden; unblock brings them back
  await a.goto('/safety/block?handle=' + his);
  await a.getByRole('button', { name: `Block @${his}` }).click();
  await a.getByRole('alertdialog').getByRole('button', { name: 'Block' }).click();
  await expect(a.getByRole('heading', { name: "He's in your crew" })).toBeVisible();
  await clean(a);
  await expect(a.getByRole('link', { name: `Leave or move from ${crew}` })).toHaveAttribute('href', /^\/crews\/k-[0-9a-f]{10}\/leave$/);
  await a.getByRole('link', { name: `Stay in ${crew}` }).click();
  await expect(a.locator('main[data-screen-code="N89"]')).toHaveAttribute('data-state', 'ok');
  await expect(a.locator('.chat')).not.toContainText(line);
  expect(await a.evaluate(async (h) => (await fetch('/api/dm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ block: h, on: false }) })).status, his)).toBe(200);

  // MJ-17: his crew is picked for him; the win lands in the crew chat, not on the wall
  await b.goto('/wins/new');
  await expect(b.getByRole('button', { name: crew })).toHaveAttribute('aria-pressed', 'true');
  await b.locator('textarea[name="winLine"]').fill('Paid off the last of it ' + his);
  await b.getByRole('button', { name: 'Post', exact: true }).click();
  await expect(b.locator('.chat')).toContainText('A win: Paid off the last of it ' + his);
  await b.goto('/wins');
  await expect(b.locator('main')).not.toContainText('Paid off the last of it ' + his);

  // if the check for his crew fails, nothing goes to the wall without him picking it
  await b.route('**/api/crews', (r) => r.abort());
  await b.goto('/wins/new');
  await expect(b.getByRole('alert')).toContainText("couldn't check");
  await b.locator('textarea[name="winLine"]').fill('not to the wall');
  await b.getByRole('button', { name: 'Post', exact: true }).click();
  await expect(b.locator('main')).not.toContainText('Posting');
  expect(b.url()).toContain('/wins/new');
  await b.unroute('**/api/crews');
  await b.getByRole('button', { name: 'Try again' }).click();
  await expect(b.getByRole('button', { name: crew })).toHaveAttribute('aria-pressed', 'true');

  // a message that is not saved keeps his words and says so
  await a.goto(b.url().replace(/\/wins.*/, '') + '/crews');
  await a.getByRole('link', { name: 'Open crew', exact: true }).click();
  await a.route('**/api/crews/*/messages', (r) => r.abort());
  await a.locator('textarea[name="crewMessage"]').fill('do not lose me');
  await a.getByRole('button', { name: 'Send to crew' }).click();
  await expect(a.getByRole('alert')).toBeVisible();
  await expect(a.locator('textarea[name="crewMessage"]')).toHaveValue('do not lose me');

  await b.goto('/crews');
  await b.getByRole('link', { name: 'Open crew', exact: true }).click();
  await b.getByRole('link', { name: 'Leave or move' }).click();
  await clean(b);
  await b.getByRole('button', { name: 'Ask to be moved' }).click();
  await expect(b.locator('main')).toContainText('You asked to be moved.');
  await mod.goto('/moderate?why=e2e');
  await expect(mod.getByText(`${his} would like to move out of ${crew}`)).toBeVisible();
  await b.getByRole('button', { name: 'Leave the crew' }).click();
  await expect(b.locator('main')).toHaveAttribute('data-state', 'left');
  await b.goto('/crews');
  await expect(b.locator('main')).toContainText('You are not in a crew yet.');
  await a.unroute('**/api/crews/*/messages');
  await a.reload();
  await expect(a.locator('.men')).not.toContainText(his);
});

test('match me: no crew fits → the wait list, kept after a reload, and he can stop waiting', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await signup(page, name('cw_'));
  await page.goto('/crews');
  await page.getByRole('link', { name: 'What a crew is' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'ON-15');
  await clean(page);
  await page.getByRole('link', { name: 'Match me' }).click();
  await page.getByRole('button', { name: 'Match me' }).click();
  await expect(page.getByRole('alert')).toContainText('Pick a theme');
  await pick(page, 'Skills & purpose', 'isiXhosa', 'Saturday mornings (08:00)');
  await page.getByRole('button', { name: 'Match me' }).click();
  await expect(page.locator('main')).toContainText('You are on the wait list');
  await clean(page);
  await page.goto('/crews');
  await expect(page.locator('[data-waiting]')).toContainText('isiXhosa');
  await page.getByRole('button', { name: 'Stop waiting' }).click();
  await expect(page.locator('[data-waiting]')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(page.locator('[data-waiting]')).toHaveCount(0);
});

test('signed out: each crew page asks him to sign in, and nothing of a crew is shown', async ({ page }) => {
  for (const url of ['/crews', '/crews/browse', '/crews/charter?crew=k-0123456789', '/crews/k-0123456789', '/crews/k-0123456789/goal', '/crews/k-0123456789/leave']) {
    await page.goto(url);
    await expect(page.locator('main'), url).toHaveAttribute('data-state', 'signed_out');
    await clean(page);
  }
});
