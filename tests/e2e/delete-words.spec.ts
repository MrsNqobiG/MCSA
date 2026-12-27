import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** G120: an open help request holds a deletion (config/retention.v0.json, openCrisisTicket), so every place that names the
    30 days says so. The same line for every man: it never tells whether he has a request open. */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE: this test DID NOT RUN'); });
const LATER = 'or later if a help request is still open';
const fits = (page: Page, sel: string) => page.locator(sel).evaluate((el) => { const w = document.documentElement.clientWidth;
  return document.documentElement.scrollWidth <= w && [el, ...el.querySelectorAll('p, b, small, button, h1')].every((e) => { const b = e.getBoundingClientRect(); return b.left >= -1 && b.right <= w + 1; }); });

for (const [width, text] of [[390, 1], [320, 2]] as const)
  test(`${width}px, text at ${text * 100}%: Privacy, the delete panel and Goodbye all say it can take longer`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript((t) => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: t })), text);
    await page.goto('/help');
    expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).ok, 'dw_' + Math.random().toString(36).slice(2, 10))).toBe(true);
    await page.goto('/?screen=privacy');
    const row = page.locator('[data-action="deleteData"]');
    await expect(row).toContainText(`Gone in 30 days, ${LATER}. Help page still works after.`);
    expect(await fits(page, '[data-action="deleteData"]')).toBe(true);
    await row.click();
    const panel = page.locator('.leave');
    await expect(panel).toContainText(`Gone in 30 days, ${LATER}. Help page still works after.`);
    await expect(panel).toContainText(`removed after the 30 days, ${LATER}.`);
    expect(await fits(page, '.leave')).toBe(true);
    expect((await new AxeBuilder({ page }).include('.leave').analyze()).violations.map((v) => v.id)).toEqual([]);
    await page.goto('/goodbye');
    await expect(page.locator('main')).toContainText(`30 days after you asked, ${LATER}.`);
    expect(await fits(page, 'main')).toBe(true);
  });
