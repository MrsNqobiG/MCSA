import { test, expect, type Page } from '@playwright/test';

/**
 * F156 (the supervisor's review of PRs 68 and 75): a browser may list its voices only a moment after the page asks. Until it
 * has, "This phone has no voice" would be false. And the webinar page's voice stops however he leaves it.
 */
const voices = (page: Page, late: boolean) => page.addInitScript((late) => {
  const w = window as unknown as { __said: string[]; __cancels: number; __come: () => void };
  let there = !late; const heard = new Set<() => void>();
  w.__said = []; w.__cancels = 0; w.__come = () => { there = true; for (const f of heard) f(); };
  class U { voice: unknown; lang = ''; rate = 1; onend?: () => void; constructor(public text: string) {} }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U, configurable: true });
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => (there ? [{ lang: 'en-ZA', localService: true, name: 'Test voice', voiceURI: 'test' }] : []),
    speak: (u: U) => { w.__said.push(u.text); }, cancel: () => { w.__cancels++; sessionStorage.setItem('cancels', String(w.__cancels)); },
    addEventListener: (_: string, f: () => void) => { heard.add(f); }, removeEventListener: (_: string, f: () => void) => { heard.delete(f); } } });
}, late);
const said = (page: Page) => page.evaluate(() => (window as unknown as { __said: string[] }).__said);
const come = (page: Page) => page.evaluate(() => (window as unknown as { __come: () => void }).__come());

test('journal: the voices come a moment later: it reads, and never said the phone has none', async ({ page }) => {
  await voices(page, true);
  await page.goto('/journal');
  await page.locator('main textarea').fill('Fixed the gate.');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  const read = page.locator('.aloud button').first();
  await read.click();
  await expect(read).toHaveText('Finding a voice. Tap to stop');
  await expect(page.locator('.aloud .said').first()).toHaveText(''); expect(await said(page)).toEqual([]);
  await come(page);
  await expect.poll(() => said(page)).toEqual(['Fixed the gate.']);
  await expect(page.locator('.aloud .said').first()).toHaveText('');
});

test('journal: he stops it while the phone is still looking for a voice: nothing is read afterwards', async ({ page }) => {
  await voices(page, true);
  await page.goto('/journal');
  await page.locator('main textarea').fill('Fixed the gate.');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  const read = page.locator('.aloud button').first();
  await read.click(); await expect(read).toHaveText('Finding a voice. Tap to stop');
  await read.click(); await expect(read).toHaveText('Read it to me');
  await come(page); await page.waitForTimeout(300);
  expect(await said(page)).toEqual([]);
});

test('spare keys: the voices come a moment later: the codes are read, and it never said the phone has none', async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  await voices(page, true);
  await page.goto('/?screen=popia');
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', 'late_' + Math.random().toString(36).slice(2, 9)); await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();
  await expect(page.locator('.codes li')).toHaveCount(5);
  const read = page.locator('[data-action="n3.read"]');
  await read.click();
  await expect(read).toHaveText('Stop reading'); await expect(page.locator('[data-keys-said]')).toHaveText('');
  await come(page);
  await expect.poll(async () => (await said(page)).length).toBeGreaterThan(0);
  await expect(page.locator('[data-keys-said]')).toHaveText('');
});

for (const way of ['a link inside the app', 'a full page load'] as const) {
  test(`webinars: the voice stops when he leaves by ${way}`, async ({ page }) => {
    await voices(page, false);
    await page.goto('/webinars?confirmed18=1');
    await page.getByRole('button', { name: 'Read transcript aloud' }).click();
    await expect.poll(async () => (await said(page)).length).toBeGreaterThan(0);
    const before = await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels);
    if (way === 'a link inside the app') {
      await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
      await page.getByRole('link', { name: 'Back to start' }).click();
      await expect(page).not.toHaveURL(/\/webinars/);
      expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same), 'the same page object: no full load').toBe(true);
      expect(await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels)).toBeGreaterThan(before);
    } else {
      await page.goto('/privacy'); // a page with no voice of its own
      expect(Number(await page.evaluate(() => sessionStorage.getItem('cancels')))).toBeGreaterThan(before);
    }
  });
}
