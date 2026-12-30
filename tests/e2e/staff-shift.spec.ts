import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator } from './targets';

/** F168 (MD-03, MD-18) — a moderator starts a shift, sees what waits, and ends it with a note the next one reads. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('start, a note that names a man is refused with his words kept, then the end and the note', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const man = 'sm_' + Math.random().toString(36).slice(2, 10), out = await browser.newContext({ ignoreHTTPSErrors: true, baseURL });
  expect((await out.request.get('/staff/shift')).status()).toBe(403);
  expect((await out.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
  expect((await out.request.get('/staff/shift')).status()).toBe(403); expect((await out.request.post('/staff/shift?/start', { headers: { origin: baseURL! }, form: {} })).status()).toBe(403); await out.close();

  await page.goto('/staff/shift');
  if (await page.getByRole('button', { name: 'Start shift' }).isVisible()) await page.getByRole('button', { name: 'Start shift' }).click(); // the demo moderator is shared: an earlier run may have left him on
  await expect(page.getByText('You are on since')).toBeVisible(); await clean(page);
  const note = `Rallies need an eye ${man.slice(3)}x`;
  await page.getByLabel('A note for the next moderator').fill(`${note}. Ask ${man}.`); await page.getByRole('button', { name: 'End shift' }).click();
  await expect(page.getByRole('alert')).toContainText(`"${man}" is a man's name`); await expect(page.getByLabel('A note for the next moderator')).toHaveValue(`${note}. Ask ${man}.`); await clean(page);
  await page.getByLabel('A note for the next moderator').fill(note); await page.getByRole('button', { name: 'End shift' }).click();
  await expect(page.getByRole('status')).toContainText('Your shift has ended'); await expect(page.locator('main')).toContainText('You are not on shift.'); await expect(page.locator('main')).toContainText(note); await clean(page);
});

test('F170: he looks a rule up, then practises on made-up reports to the end', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/staff/shift'); await page.getByRole('link', { name: 'Rules and guidance' }).click(); await expect(page.locator('main')).toContainText('Nothing here is policy until the operator signs it.'); await clean(page);
  await page.getByLabel('Look for a word').fill('scam'); await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('status')).toContainText('What holds "scam"'); await expect(page.getByRole('heading', { name: 'What you never do' })).toHaveCount(0); await clean(page);
  await page.getByRole('link', { name: 'Practise on made-up reports' }).click(); await expect(page.locator('main')).toContainText('PRACTICE. Not a real person.');
  await page.getByRole('button', { name: 'Keep it' }).click(); await expect(page.locator('[data-last]')).toContainText('The guidance says: Remove it.'); await clean(page);
  // F472: by number, each one waited for. "Is the button there?" asked once while the next page is loading says no, and the walk stopped at report 3
  const of = Number((await page.getByRole('heading', { name: /^Report 2 of \d+$/ }).innerText()).split(' ').pop()); expect(of).toBeGreaterThan(2);
  for (let i = 2; i <= of; i++) { await expect(page.getByRole('heading', { name: `Report ${i} of ${of}`, exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Keep it' }).click(); }
  await expect(page.getByRole('heading', { name: /^Done/ })).toBeVisible(); await clean(page);
});
