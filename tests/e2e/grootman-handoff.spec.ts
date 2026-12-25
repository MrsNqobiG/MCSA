import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import { submitForm } from './targets';
import cfg from '../../config/grootman-handoff.v0.json' with { type: 'json' };

/** GM-25, GM-26 at 320 px, axe clean. Synthetic words only. */
async function fits(page: Page, what: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${what}: no sideways scroll`).toBe(true);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${what}: ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}

test('signed out: the numbers and the next step are there, with nothing to send', async ({ page }) => {
  await page.goto('/grootman/handoff');
  await expect(page.locator('main a[href^="tel:"]').first()).toBeVisible();
  await expect(page.getByRole('link', { name: "I'm worried about him" })).toHaveAttribute('href', '/worried?from=grootman');
  await expect(page.locator('main button[type="submit"], main form')).toHaveCount(0);
  await fits(page, 'GM-25');
  await page.goto('/grootman/handoff/after');
  await expect(page.getByRole('link', { name: 'Sign in to ask' })).toBeVisible();
  await expect(page.locator('main').getByText('Or talk to someone outside MCSA')).toBeVisible();
  await expect(page.locator('main a[href^="tel:"]').first()).toBeVisible();
  await fits(page, 'GM-26 signed out');
  await expect(page.locator('main form')).toHaveCount(0);
});

test('from a worry to the offer: he asks to talk, and the note names no man', async ({ page }) => {
  await page.goto('/worried?from=grootman');
  await page.getByRole('link', { name: 'What to do if he is in danger' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'GM-25');
  if (!cfg.messageOn) await expect(page.getByText(/switched off until a clinician signs it/)).toBeVisible();
  const ok = await page.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'handoff spec passphrase', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).ok, 'groot' + randomBytes(5).toString('hex'));
  test.skip(!ok, 'NO DATABASE — this test DID NOT RUN');
  await page.getByRole('link', { name: 'Afterwards: something for you' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'GM-26');
  await expect(page.locator('main a[href="/grootman"]')).toHaveText('Not now');
  await fits(page, 'GM-26');
  await submitForm(page, page.getByRole('button', { name: 'Ask to talk to the coordinator' }));
  await expect(page.getByRole('status')).toContainText('Your note is with the MCSA team');
  await fits(page, 'GM-26 sent');
  await page.getByRole('link', { name: 'Open my notes' }).click();
  await expect(page.getByText(cfg.ask)).toBeVisible();
});
