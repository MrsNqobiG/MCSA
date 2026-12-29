import { test, expect } from '@playwright/test';

/** F422 (ON-02): the iPhone steps know from the phone, not from the address, whether MCSA is on the home screen; Got it goes back where he was. */
test.use({ viewport: { width: 320, height: 640 } });
test('three steps he can hear, and Got it takes him back to the page he came from', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { spoke: string[] }; w.spoke = [];
    class U { onend: (() => void) | null = null; constructor(public text: string) {} }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U, configurable: true });
    Object.defineProperty(window, 'speechSynthesis', { value: { speak: (u: U) => w.spoke.push(u.text), cancel() {}, getVoices: () => [{ lang: 'en-ZA', localService: true, name: 'Test voice', voiceURI: 'test' }] }, configurable: true });
  });
  await page.goto('/welcome/install?platform=ios'); await page.locator('[data-action="on01.iosGuide"]').click(); await page.waitForURL('**/welcome/install/iphone');
  await expect(page.locator('main ol.steps li')).toHaveCount(3); await page.getByRole('button', { name: 'Read steps aloud' }).click();
  expect(await page.evaluate(() => (window as unknown as { spoke: string[] }).spoke)).toEqual([expect.stringContaining('Step 1')]); await page.getByRole('button', { name: 'Stop reading' }).click(); await expect(page.getByRole('button', { name: 'Read steps aloud' })).toBeVisible();
  await page.getByRole('link', { name: 'Got it' }).click(); await expect(page).toHaveURL(/\/welcome\/install\?platform=ios$/);
});

test('opened from the home screen it says so, and a word in the address changes nothing', async ({ page, context }) => {
  await page.goto('/welcome/install/iphone?state=installed'); await expect(page.locator('main ol.steps li')).toHaveCount(3); await expect(page.getByRole('button', { name: 'Read steps aloud' })).toBeVisible();
  const home = await context.newPage(); await home.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }));
  await home.goto('/welcome/install/iphone'); await expect(home.getByRole('status')).toContainText('MCSA is already on your home screen.'); await expect(home.locator('main ol.steps')).toHaveCount(0);
  await home.goto('/welcome/install'); await expect(home.locator('main')).toHaveAttribute('data-install-state', 'installed');
});
