import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator } from './targets';
import cfg from '../../config/moderator-guide.v0.json' with { type: 'json' };

/** L971 (MD-18, MD-20, MD-22): the note that goes by itself when the signal is back, his own practice log, the notices he read. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
const start = async (page: Page) => { await page.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); };

test('MD-18: with no signal his note waits in the open page, is not on the phone, and goes by itself when the signal is back', async ({ page, context }) => {
  await start(page); await page.goto('/staff/shift');
  if (await page.getByRole('button', { name: 'Start shift' }).isVisible()) await page.getByRole('button', { name: 'Start shift' }).click();
  const note = 'Late note ' + Math.random().toString(36).slice(2, 10);
  await page.getByLabel('A note for the next moderator').fill(note);
  await context.setOffline(true); await page.getByRole('button', { name: 'End shift' }).click();
  await expect(page.getByRole('alert')).toContainText('Not sent yet.'); await expect(page.getByLabel('A note for the next moderator')).toHaveValue(note);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain(note);
  await context.setOffline(false);
  await expect(page.getByRole('status')).toContainText('Your shift has ended'); await expect(page.locator('main')).toContainText(note); await clean(page);
});

test('MD-20: he takes each made-up report first, saves a finished run in his own log, and clears it', async ({ page }) => {
  await start(page); await page.goto('/staff/practice');
  if (await page.getByRole('button', { name: 'Clear my log' }).isVisible()) await page.getByRole('button', { name: 'Clear my log' }).click();
  await expect(page.getByText('Nothing kept yet.')).toBeVisible(); await expect(page.getByText(cfg.practice[0].text)).toHaveCount(0); await clean(page);
  await page.getByRole('button', { name: 'Take it' }).click(); await expect(page.getByText(cfg.practice[0].text)).toBeVisible(); await clean(page);
  await page.goto('/staff/practice?a=' + cfg.practice.map((p) => p.best[0]).join('')); await clean(page);
  await page.getByRole('button', { name: 'Save this run in my log' }).click();
  await expect(page.getByRole('status')).toContainText('Saved. Only you can see it.'); await expect(page.locator('main')).toContainText(`${cfg.practice.length} of ${cfg.practice.length} the same as the guidance`); await clean(page);
  await page.getByRole('button', { name: 'Clear my log' }).click(); await expect(page.getByText('Nothing kept yet.')).toBeVisible();
});

test('MD-22: the notice he read is in his record', async ({ page }) => {
  await start(page); await page.goto('/staff/notice');
  const read = page.getByRole('button', { name: 'I have read this' }); if (await read.isVisible()) { await read.click(); await expect(read).toHaveCount(0); }
  await page.goto('/staff/record'); await expect(page.getByRole('heading', { name: 'What you read' })).toBeVisible(); await expect(page.locator('main')).toContainText('What is written down about you, version'); await clean(page);
});
