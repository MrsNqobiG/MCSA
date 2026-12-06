import { test, expect } from '@playwright/test';

/**
 * U4 (UI/UX audit 6 Dec, gap 5): the consent cards (A2b, and S2 where it shares them). Each switch says its state in a
 * WORD as well as by colour and position (WCAG 1.4.1, "meaning never by colour alone"), and no single letter stands in
 * for an icon. The consent words themselves are untouched (tests/unit/consent-words.test.ts guards them).
 */
test('A2b: every switch shows On or Off in words, matching its real state, and carries an icon, never a bare letter', async ({ page }) => {
  await page.goto('/?screen=consent');
  const rows = page.locator('[data-action="c.toggle"][role="switch"]');
  await expect(rows).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    const row = rows.nth(i);
    const on = (await row.getAttribute('aria-checked')) === 'true';
    await expect(row.locator('[data-state-word]')).toHaveText(on ? 'On' : 'Off');
    await expect(row.locator('svg')).toHaveCount(1);
    await expect(row.locator('.glyph')).toHaveCount(0);
  }
  // the word follows a tap
  const third = rows.nth(2);
  const before = await third.locator('[data-state-word]').textContent();
  await third.click();
  await expect(third.locator('[data-state-word]')).not.toHaveText(before ?? '');
  // the switch's accessible name is still its title first (the word is not read twice)
  await expect(rows.nth(0)).toHaveAccessibleName(/^App experience/);
});

test('S2: the same four switches carry the same icon and On/Off word as A2b', async ({ page }) => {
  await page.goto('/?screen=privacy');
  const rows = page.locator('[data-action="c.toggle"][role="switch"]');
  await expect(rows).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    const row = rows.nth(i);
    const on = (await row.getAttribute('aria-checked')) === 'true';
    await expect(row.locator('[data-state-word]')).toHaveText(on ? 'On' : 'Off');
    await expect(row.locator('svg')).toHaveCount(1);
  }
  const last = rows.nth(3); const before = await last.getAttribute('aria-checked');
  await last.click();
  await expect(last).not.toHaveAttribute('aria-checked', before ?? '');
  await expect(last.locator('[data-state-word]')).toHaveText(before === 'true' ? 'Off' : 'On');
});
