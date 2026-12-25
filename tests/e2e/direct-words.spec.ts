import { test, expect } from '@playwright/test';

/** F164: direct wording shows the help card in the composer. Before, the card used the design's own nine phrases and stayed away. */
test('"I want to kill myself" in the composer: the help card is there, the post still goes, ordinary talk shows none', async ({ page }) => {
  await page.goto('/?screen=composer');
  const screen = page.locator('[data-screen-label="A5 Composer + routing"]'), box = page.locator('textarea').first();
  const talk = screen.getByRole('button', { name: 'Talk to someone' });
  // as gbv.spec.ts (GC10): the first fill can land before the app listens
  await expect(async () => { await box.fill(''); await box.fill('Synthetic. I want to kill myself.'); await expect(talk).toBeVisible({ timeout: 2_000 }); }).toPass({ timeout: 15_000 });
  for (const t of ['SUICIDE', 'I don’t want to live anymore', "i don't want to live anymore", 'i dont want to live anymore', 'kill my self']) {
    await box.fill('Braai on Saturday?'); await expect(talk).toHaveCount(0);
    await box.fill(t); await expect(talk, t).toBeVisible();
  }
  await expect(screen).not.toContainText(/flagged|tier|Nobody was notified/i);
  await expect(screen.locator('[data-action="share"]'), 'nothing holds the post').toBeEnabled();
  await talk.click();
  await expect(page.getByRole('button', { name: 'Talk to a human now' }), 'the crisis screen, one tap from the numbers').toBeVisible();
});
