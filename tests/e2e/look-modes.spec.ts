import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * R1-R8 quality-gate review: the rebuilt screens were only ever axe-checked in the default (light, Best experience).
 * Here every rebuilt screen is checked in DARK and in the two plain modes, at 320 px, with contrast computed by axe; and
 * the app's own panels are proven to sit above the new tab bar (they were painted under it). Nothing is listed as known:
 * any finding fails. NOT covered (listed, not claimed): large font, TalkBack, a real phone.
 */
const REBUILT = ['home', 'rooms', 'room', 'roomSettings', 'profile', 'member', 'dms', 'dm', 'notifs', 'search', 'saved', 'settings', 'learn', 'lesson', 'bigbro', 'experts', 'expertProfile', 'book'];

async function setUp(page: Page, theme: 'light' | 'dark', mode: 'best' | 'offline' | 'saver') {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/access');
  await page.evaluate(([t, m]) => {
    if (t === 'dark') localStorage.setItem('mcsa.theme.v1', 'dark'); else localStorage.removeItem('mcsa.theme.v1');
    if (m === 'best') localStorage.removeItem('mcsa.mode.v1'); else localStorage.setItem('mcsa.mode.v1', m);
  }, [theme, mode] as const);
}

for (const [theme, mode] of [['dark', 'best'], ['light', 'saver'], ['dark', 'offline']] as const) {
  test(`axe + 320 px on every rebuilt screen: ${theme}, ${mode}`, async ({ page }) => {
    await setUp(page, theme, mode);
    const bad: string[] = [];
    for (const s of REBUILT) {
      await page.goto(`/?screen=${s}`);
      await page.waitForTimeout(150);
      expect(await page.locator('html').getAttribute('data-theme')).toBe(theme === 'dark' ? 'dark' : null);
      expect(await page.locator('html').getAttribute('data-mode')).toBe(mode === 'best' ? null : mode);
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) bad.push(`${s}: overflow at 320 px`);
      const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
      for (const v of axe.violations) bad.push(`${s}: ${v.id} (${v.nodes.length}; first ${v.nodes[0]?.target?.join(' ')})`);
      // plain modes: no photograph and no handwritten face is ever requested
      if (mode !== 'best') expect(await page.locator('.lk-photo').count(), `${s} photo in ${mode}`).toBe(0);
    }
    expect(bad).toEqual([]);
  });
}

test('the app\'s own panels sit above the tab bar: the demo report notice\'s button is the element under its centre', async ({ page }) => {
  await setUp(page, 'light', 'best');
  await page.goto('/?screen=home');
  await page.locator('[data-action="p.report"]').first().click();
  const panelButton = page.locator('[data-host-screen] .foot button, .panel .foot button').first();
  await expect(panelButton).toBeVisible();
  const box = await panelButton.boundingBox();
  expect(box).not.toBeNull();
  const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e?.closest('button')?.textContent?.trim() ?? e?.tagName ?? ''; }, [box!.x + box!.width / 2, box!.y + box!.height / 2] as const);
  expect(hit).toBe((await panelButton.textContent())?.trim());
});

test('Best experience shows photographs; switching to Battery saver in Settings removes them at once and says the trade-off', async ({ page }) => {
  await setUp(page, 'light', 'best');
  await page.goto('/?screen=rooms');
  await expect(page.locator('.lk-photo').first()).toBeAttached();
  await page.goto('/?screen=settings');
  await page.locator('[data-mode-pick="saver"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'saver');
  await expect(page.getByRole('status').filter({ hasText: 'Battery saver.' })).toContainText('Plainer and stiller to look at.');
  await page.goto('/?screen=rooms');
  await expect(page.locator('.lk-photo')).toHaveCount(0);
});
