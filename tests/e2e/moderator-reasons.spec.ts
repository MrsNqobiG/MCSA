import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** L984, L985: a note he may leave out, and one reason for each queue in a shift. His own account, so no other test's shift is touched. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};

test('on shift the reports page asks once, he can change his reason, and it asks again after the shift', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE: this test DID NOT RUN');
  const ask = page.getByLabel('Why are you opening this queue?'), reason = page.locator('[data-reason]');
  await page.goto('/moderate?why=before%20the%20shift'); await page.goto('/moderate'); await expect(ask).toBeVisible();
  await page.goto('/staff/shift'); await page.getByRole('button', { name: 'Start shift' }).click(); await expect(page.getByRole('button', { name: 'End shift' })).toBeVisible();
  await page.goto('/moderate'); await ask.fill('the morning reports'); await page.getByRole('button', { name: 'Open queue' }).click(); await expect(reason).toContainText('the morning reports');
  await page.goto('/moderate'); await expect(reason).toContainText('Your reason: the morning reports.'); await clean(page);
  await page.goto('/moderate/decisions'); await expect(page.getByLabel('Why are you opening the decision log?')).toBeVisible(); // another queue asks for itself
  await page.goto('/moderate'); await page.getByRole('link', { name: 'Give another reason' }).click(); await ask.fill('a second round'); await page.getByRole('button', { name: 'Open queue' }).click();
  await page.goto('/moderate'); await expect(reason).toContainText('a second round');
  await page.goto('/staff/shift'); await page.getByRole('button', { name: 'End shift' }).click(); await expect(page.getByRole('status')).toContainText('Your shift has ended');
  await page.goto('/moderate'); await expect(ask).toBeVisible();
});

test('a report is closed without a note, and the log says there was none', async ({ page, browser }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE: this test DID NOT RUN');
  const man = await browser.newContext(), tag = Math.random().toString(36).slice(2, 10);
  try {
    const p = await man.newPage(); await p.goto('/signin');
    expect(await p.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'mr_' + tag)).toBe(200);
    expect(await p.evaluate(async (t) => (await fetch('/api/reports', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'dm', ref: 'mr_' + t, reason: `synthetic ${t}` }) })).status, tag)).toBe(200);
    await page.goto('/moderate?why=e2e'); const card = page.locator('article.item', { hasText: `synthetic ${tag}` });
    await expect(card.getByLabel('Your note, if you want to add one')).toBeVisible(); await card.getByRole('button', { name: 'Close this report' }).click();
    await expect(page.getByRole('status')).toContainText('Recorded: kept.'); await clean(page);
    await page.goto('/moderate/decisions?why=e2e'); await expect(page.locator('[data-decision]', { hasText: `synthetic ${tag}` })).toContainText('No note.'); await clean(page);
  } finally { await man.close(); }
});
