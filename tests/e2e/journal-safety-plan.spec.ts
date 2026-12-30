import { expect } from '@playwright/test';
import lexicon from '../../config/lexicon.v2.json' with { type: 'json' };
import { test, openFresh } from './signal';

test.use({ serviceWorkers: 'allow' });
/** BM-12 → N24: from the journal's help card to his safety plan and back, with no signal. His entry is already saved. */
const heavy = (lexicon as { categories: Record<string, { en?: string[] }> }).categories.distress.en![0];
test('no signal: the help card in the journal opens his safety plan, and his entry is still there after', async ({ context, signal }) => {
  const page = await context.newPage(); await page.setViewportSize({ width: 320, height: 700 }); await page.goto('/journal');
  test.skip(!(await page.evaluate(async () => { try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 8000))]); return true; } catch { return false; } })), 'NO SERVICE WORKER: this test DID NOT RUN');
  await expect.poll(() => page.evaluate(async () => { for (const k of await caches.keys()) { const c = await caches.open(k); if (k.startsWith('mcsa-shell-') && (await c.match('/journal')) && (await c.match('/safety-plan'))) return true; } return false; }), { timeout: 60_000 }).toBe(true);
  await signal.cut(page); await openFresh(page, '/journal');
  await page.getByLabel('Write what you want').fill(`Today ${heavy}.`); await page.getByRole('button', { name: 'Save to this phone' }).click();
  await page.locator('aside.card').getByRole('link', { name: 'My safety plan' }).click(); await page.waitForURL('**/safety-plan'); await expect(page.locator('main')).toHaveAttribute('data-state', 'ready'); await expect(page.getByRole('heading', { level: 1 })).toContainText(/safety plan/i);
  await openFresh(page, '/journal'); await expect(page.locator('li .text')).toHaveText(`Today ${heavy}.`);
});
