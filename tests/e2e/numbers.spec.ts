import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** F242 (N77) — anyone reads how our numbers are made: signed out, from About MCSA, 320 px, large text, light and dark. */
test('signed out, from About, with the numbers the app works with', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings/about'); await page.getByRole('link', { name: 'How our numbers are made' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How our numbers are made'); await settled(page);
  const { default: map } = await import('../../config/brotherhood-map.v0.json', { with: { type: 'json' } });
  await expect(page.locator('[data-count="map"]')).toContainText(`from ${map.minProvinceCount} men, rounded to the nearest ${map.roundTo}`); await expect(page.locator('main')).not.toContainText(/undefined|null|NaN/);
  const h = () => page.locator('main p').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), normal = await h();
  for (const theme of ['light', 'dark']) for (const size of ['1', '2']) {
    await page.evaluate(([t, s]) => { document.documentElement.setAttribute('data-theme', t); document.documentElement.style.setProperty('--access-text', s); }, [theme, size]); await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null))));
    expect(await h(), 'the text really is this size').toBeCloseTo(normal * Number(size), 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${theme} ${size}`).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await page.getByRole('link', { name: 'About MCSA' }).click(); await expect(page.locator('[data-screen-code="N41"]')).toBeVisible();
});
