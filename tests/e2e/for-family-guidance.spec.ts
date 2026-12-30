import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test as signalTest, expect as signalExpect } from './signal';
import { settled, turn } from './targets';

/** F415 (ON-32, ON-06): how to notice and how to talk, for the people who love him. No account, nothing sent, and it opens with no signal. */
const ASK = 'Are you thinking about ending your life?';

test('somebody worried about a man gets from the front page to how to talk to him, and nothing is sent', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(new URL(r.url()).pathname); });
  await page.goto('/');
  await page.locator('a[href="/welcome/someone-else"]').first().click();
  await page.waitForURL('**/welcome/someone-else');
  await page.getByRole('link', { name: 'For the people who love him' }).click();
  await page.waitForURL('**/for-family');
  const main = page.getByRole('main');
  await expect(main.getByText('No clinician has checked this advice yet.')).toBeVisible(); // said before the advice, not after
  for (const h of ['What you might notice', 'How to talk to him', 'If you are afraid of him', 'Look after yourself']) await expect(main.getByRole('heading', { name: h, exact: true })).toBeVisible();
  await expect(main.getByText(ASK)).toBeVisible();
  // help stands before the advice and again straight after it
  await expect(main.locator('.help-out a')).toHaveCount(2);
  for (const a of await main.locator('.help-out a').all()) await expect(a).toHaveAttribute('href', '/help');
  await expect(main.getByRole('button', { name: /read aloud/i })).toBeEnabled();
  expect(sent.filter((p) => !p.startsWith('/api/telemetry')), 'nothing about her or him leaves').toEqual([]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`it reads at 320 px in ${theme}, at double text too, and passes the accessibility checks`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/for-family');
    await expect(page.locator('[data-action="on32.share"]')).toBeEnabled();
    await turn(page, theme);
    await settled(page);
    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
    await page.evaluate(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: 2 })));
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

signalTest.describe('no signal', () => {
  signalTest.use({ serviceWorkers: 'allow' });
  signalTest('a phone that has the app opens the advice with no signal, though this page was never opened before', async ({ page, signal }) => {
    await page.goto('/welcome/someone-else');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await signalExpect.poll(() => page.evaluate(async () => { let n = 0; for (const c of await caches.keys()) n += (await (await caches.open(c)).keys()).length; return n; })).toBeGreaterThan(100);
    await page.waitForLoadState('networkidle');
    await signal.cut(page);
    await page.getByRole('link', { name: 'For the people who love him' }).click();
    await signalExpect(page.getByText(ASK)).toBeVisible();
  });
});
