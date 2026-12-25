import { test, expect } from '@playwright/test';

/**
 * U2 (UI/UX audit 6 Dec, gap 1: "the native pages are a different app"): every member-facing native page wears the
 * website look (the shared .lk-page shell: the theme, the display face on the title, DM Sans body, the look's buttons
 * and inputs), and its help link stays PLAIN (outside the look, system font, LOCKED). Text size: the page follows his
 * setting through the look's own seam (--access-text), not the browser zoom.
 */
const PAGES = ['/signin', '/recover', '/tools', '/directory', '/firesides', '/access'];
for (const url of PAGES) {
  test(`${url} wears the website look; its help link stays plain`, async ({ page }) => {
    await page.goto(url);
    const look = await page.evaluate(() => {
      const shell = document.querySelector('.lk-page');
      const h1 = document.querySelector('.lk-page h1');
      const help = document.querySelector('a.help-link');
      return {
        shell: Boolean(shell),
        h1Font: h1 ? getComputedStyle(h1).fontFamily : '',
        helpInside: Boolean(help && shell?.contains(help)),
        helpFont: help ? getComputedStyle(help).fontFamily : ''
      };
    });
    expect(look.shell, 'the page is inside the look').toBe(true);
    expect(look.h1Font).toContain('Cormorant Garamond');
    expect(look.helpInside, 'the help link is outside the look').toBe(false);
    expect(look.helpFont).not.toMatch(/Cormorant|DM Sans|Montserrat|Caveat/);
  });
}

test('a native page in the look follows his text size (the look seam), and nothing scrolls sideways at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/signin');
  // F102: once the page's code starts it sets his saved text size again. Set ours after that, or it is put back to 1 between two lines of this test.
  await page.locator('html[data-ready]').waitFor({ state: 'attached' });
  const before = await page.locator('.lk-page h1').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  await page.evaluate(() => { document.documentElement.setAttribute('data-access-text', '1.5'); document.documentElement.style.setProperty('--access-text', '1.5'); });
  const after = await page.locator('.lk-page h1').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(after).toBeCloseTo(before * 1.5, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('the moderator desk and expert checks wear the website look; their help link stays plain (U2d)', async ({ page }) => {
  const { signInAsDemoModerator } = await import('./targets');
  test.skip(!process.env.SEED_MOD_PASSPHRASE, 'no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  expect(await signInAsDemoModerator(page)).toBe(true);
  for (const url of ['/moderate?why=look%20check', '/verify?why=look%20check']) {
    await page.goto(url);
    const look = await page.evaluate(() => ({
      shell: Boolean(document.querySelector('.lk-page')),
      h1: getComputedStyle(document.querySelector('.lk-page h1')!).fontFamily,
      helpInside: Boolean(document.querySelector('.lk-page a.help-link'))
    }));
    expect(look.shell, url).toBe(true);
    expect(look.h1, url).toContain('Cormorant Garamond');
    expect(look.helpInside, url).toBe(false);
  }
});
