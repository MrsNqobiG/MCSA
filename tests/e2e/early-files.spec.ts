import { test, expect } from '@playwright/test';
import { OPENED_EARLY } from '../../tools/vite/early-files.mjs';

/** F390: in the built app, a page men open early asks for its scripts together with its own file; any other page asks for its style files only.
 *  The browser shows it: whatever Home's list names is put in the page's head as an early request, and only that list names a page's own file. */
test.use({ serviceWorkers: 'block' });
for (const [path, early] of [...OPENED_EARLY.map((p) => [p, true] as const), ...['/events', '/events/new', '/wins/new'].map((p) => [p, false] as const)]) {
  test(`${path}: Home's list ${early ? 'names' : 'does not name'} its scripts`, async ({ page }) => {
    await page.goto('/'); await page.waitForLoadState('networkidle');
    const own: string[] = []; page.on('request', (r) => { if (/\/immutable\/nodes\/\d+\.[^/]+\.js$/.test(r.url())) own.push(r.url()); });
    await page.evaluate((to) => { (window as unknown as { same: boolean }).same = true; const a = document.createElement('a'); a.href = to; document.body.append(a); a.click(); }, path);
    await page.waitForURL((u) => u.pathname !== '/'); await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => (window as unknown as { same?: boolean }).same), 'it came through the app, not as a whole new page').toBe(true);
    expect(own[0], 'its own file was asked for').toBeTruthy();
    expect(await page.evaluate((file) => [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"]')].some((l) => l.href === file), own[0])).toBe(early);
  });
}
