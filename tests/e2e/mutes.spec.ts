import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/**
 * F19 through the real screens: MS-12 mute from a man's profile, what it changes in the Fireside, and unmute from ST-06; ST-06's
 * counts switch on the next post; MS-13 after blocking a crew mate is in crews.spec.ts. Needs the database. Synthetic accounts only.
 */
test.use({ serviceWorkers: 'block' }); // the lost answer below is made by the test's own network, which a worker goes around
const db = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
}
const post = (page: Page, body: unknown) => page.evaluate(async (b) => (await (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json()).postId as string, body);
const clean = async (page: Page) => {
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

test('MS-12: mute a man: his replies go from the page; Messages and privacy lists him, and unmute brings them back', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const me = name('mm_'), bro = name('mb_');
  await signup(page, me); await signup(b, bro);
  const top = await post(page, { roomId: 'father', body: 'a line to answer' });
  await post(b, { roomId: 'father', body: 'words from ' + bro, parentId: top });
  await page.goto('/posts/' + top);
  await expect(page.getByText('words from ' + bro)).toBeVisible();
  await page.goto('/safety/mute?handle=' + bro);
  await expect(page.getByRole('heading', { name: `Mute ${bro}?` })).toBeVisible();
  await clean(page);
  await page.getByRole('button', { name: `Mute ${bro}` }).click();
  await expect(page.getByText(`${bro} is muted. He is not told.`)).toBeVisible();
  await page.goto('/posts/' + top);
  await expect(page.getByText('a line to answer')).toBeVisible();
  await expect(page.getByText('words from ' + bro)).toHaveCount(0);
  await page.goto('/settings/messages');
  await expect(page.getByRole('listitem').filter({ hasText: bro })).toBeVisible();
  await clean(page);
  await page.getByRole('button', { name: `Unmute ${bro}` }).click();
  await expect(page.getByText(`${bro} is not muted any more.`)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Men you muted' })).toBeFocused();
  await page.goto('/posts/' + top);
  await expect(page.getByText('words from ' + bro)).toBeVisible();
  // F30: no answer: it waits on the phone, says so, and goes by itself
  await page.goto('/safety/mute?handle=' + bro);
  await page.route('**/api/mutes', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page.getByRole('button', { name: `Mute ${bro}` }).click();
  await expect(page.getByText(`${bro} will be muted then.`)).toBeVisible();
  await expect(page.getByRole('heading', { name: `Muting ${bro} is waiting` })).toBeVisible();
  await clean(page);
  await page.unrouteAll();
  await page.goto('/goals'); // any page sends it
  await expect.poll(() => page.evaluate(async () => (await (await fetch('/api/mutes')).json()).muted)).toEqual([bro]);
  await page.goto('/safety/mute?handle=nobody_zz_1');
  await page.getByRole('button', { name: 'Mute nobody_zz_1' }).click();
  await expect(page.getByText("Not saved. We can't find him.")).toBeVisible();
  await ctx.close();
});

test('MS-12: Mute is on his profile and in the conversation info; a mute page with no name says what to do', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  const bro = name('mb_');
  await signup(page, name('mm_')); await signup(b, bro);
  await post(b, { roomId: 'father', body: 'find me ' + bro });
  await page.goto('/?screen=home');
  await page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: 'find me ' + bro }).locator('[data-action="p.openMember"]').click();
  const a15 = page.locator('[data-screen-label="A15 Member profile"]'), mute = a15.getByRole('link', { name: 'Mute', exact: true });
  await expect(mute).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await mute.click();
  await expect(page.getByRole('heading', { name: `Mute ${bro}?` })).toBeVisible();
  await page.goto('/safety/mute');
  await expect(page.getByRole('heading', { name: 'Mute someone' })).toBeVisible();
  await ctx.close();
});

test('ST-06: "Show my counts on new posts" is saved and used by his next post; opened from Settings', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  await signup(page, name('mc_'));
  await page.goto('/?screen=settings');
  await page.getByRole('link', { name: /Messages & privacy/ }).click();
  await expect(page).toHaveURL(/\/settings\/messages$/);
  const flip = page.getByRole('switch', { name: 'Show my counts on new posts' });
  await expect(flip).not.toBeChecked();
  await flip.click();
  await expect(page.getByText('Saved. New posts start with their counts shown.')).toBeVisible();
  await page.reload();
  await expect(flip).toBeChecked();
  const id = await post(page, { roomId: 'father', body: 'counts shown' });
  expect(await page.evaluate(async (p) => JSON.stringify(await (await fetch('/api/posts/' + p)).json()), id)).toMatch(/"counts":"shown"|"showCounts":true/);
  await expect(page.getByRole('link', { name: 'Read receipts' })).toHaveAttribute('href', '/messages/receipts');
});
