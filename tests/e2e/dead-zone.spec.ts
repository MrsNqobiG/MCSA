import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect } from './signal';

// F66 (ST-17): the dead-zone forecast. It lives on the phone, so it is read from the phone's storage here, and signal is really cut.
test.use({ viewport: { width: 320, height: 640 } });
const KEY = 'mcsa.deadzone.v1';
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as { on: boolean; day: string; today: [number, number]; days: number; seen: number[]; lost: number[] } | null, KEY);
/** eight days on which MCSA went unanswered from 17:00 to 19:00 and answered at 09:00 */
const seed = (page: Page) => page.evaluate((k) => {
  const seen = Array<number>(24).fill(0), lost = Array<number>(24).fill(0);
  seen[9] = seen[17] = seen[18] = lost[17] = lost[18] = 8;
  localStorage.setItem(k, JSON.stringify({ on: true, day: '2026-11-08', today: [0, 0], days: 8, seen, lost }));
}, KEY);

test.describe('with signal', () => {
  test.use({ serviceWorkers: 'block' });

  test('from Settings: on and still learning; off is kept and stops the notes; on again, an answer and no answer are each noted for this hour; nothing is sent', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET' || /dead|forecast|seen|lost/i.test(r.url().replace('/settings/dead-zone', '').replace(/\/_app\/[^?]*/, ''))) sent.push(`${r.method()} ${r.url()}`); });
    await page.goto('/?screen=settings');
    await page.locator('[data-deadzone-link]').click();
    const main = page.locator('main[data-screen-code="ST-17"]');
    await expect(main).toHaveAttribute('data-forecast', 'learning');
    await expect(main).toContainText('Not enough history yet. It has 0 of the 7 days it needs.');
    await expect(main).toContainText('No location. It never leaves the phone.');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
    const sw = page.getByRole('switch', { name: 'Learn when my signal drops' });
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    await clean(page);

    await sw.click();
    await expect(page.locator('#dz-said')).toHaveText('Off. Your phone has stopped learning.');
    await expect(sw).toBeFocused(); // he stays on the switch
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    await expect(main).toHaveAttribute('data-forecast', 'off');
    expect((await stored(page))?.on).toBe(false);
    await clean(page);
    // off: a page that asks MCSA and gets no answer leaves no note
    await page.route('**/api/sponsor-code', (r) => r.abort());
    await page.goto('/settings/sponsor-code');
    await expect(page.locator('main[data-state="error"]')).toBeVisible();
    expect(await stored(page)).toMatchObject({ on: false, day: '', today: [0, 0], days: 0 });

    await page.goto('/settings/dead-zone'); // still off after a fresh load
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    await sw.click();
    await expect(page.locator('#dz-said')).toHaveText('On. Your phone is learning again.');
    await page.goto('/settings/sponsor-code'); // no answer: noted, for this hour
    await expect(page.locator('main[data-state="error"]')).toBeVisible();
    let now = (await stored(page))!;
    expect([now.today[0], now.today[1] !== 0, now.days]).toEqual([0, true, 0]);
    expect(now.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await page.unroute('**/api/sponsor-code');
    await page.reload(); // an answer (he is signed out, and that is an answer): noted
    await expect(page.locator('main[data-state="signed_out"]')).toBeVisible();
    now = (await stored(page))!;
    expect(now.today[0]).not.toBe(0);
    await page.goto('/settings/dead-zone');
    await expect(main).toContainText('It has 1 of the 7 days it needs.');
    expect(sent.filter((s) => !s.includes('/api/sponsor-code'))).toEqual([]);
  });

  test('with history it names the hours; a phone that refuses storage is told so; Forget clears it', async ({ page }) => {
    await page.goto('/settings/dead-zone');
    await seed(page);
    await page.reload();
    const main = page.locator('main[data-screen-code="ST-17"]');
    await expect(main).toHaveAttribute('data-forecast', 'drops');
    await expect(main).toContainText('From 8 days of notes, your signal has usually dropped at about:');
    await expect(main.getByRole('listitem')).toHaveText(['17:00 to 19:00']);
    await expect(main).not.toContainText(/saved ahead|saves things/i); // forecast only: no promise to save ahead
    await clean(page);
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('full'); }; });
    await page.getByRole('button', { name: 'Forget what it learned' }).click();
    await page.getByRole('button', { name: 'Yes, forget them' }).click();
    await expect(page.locator('#dz-said')).toHaveText("This phone didn't let us save that. Nothing changed.");
    await expect(main).toHaveAttribute('data-forecast', 'drops');
    await page.reload();
    await expect(main).toHaveAttribute('data-forecast', 'drops');
    // a note another page took since this one opened is not undone by the switch
    await page.evaluate((k) => { const l = JSON.parse(localStorage.getItem(k)!); l.today = [1 << 5, 0]; l.day = '2026-11-09'; localStorage.setItem(k, JSON.stringify(l)); }, KEY);
    await page.getByRole('switch', { name: 'Learn when my signal drops' }).click();
    expect(await stored(page)).toMatchObject({ on: false, today: [1 << 5, 0], days: 8 });
    await page.getByRole('switch', { name: 'Learn when my signal drops' }).click();
    await page.getByRole('button', { name: 'Forget what it learned' }).click();
    // F428: it asks first, and says what goes
    await expect(page.locator('#dz-q')).toBeFocused();
    await expect(page.locator('#dz-q')).toHaveText("Forget 9 days of notes? They can't be brought back.");
    await clean(page);
    await page.getByRole('button', { name: 'Keep them' }).click();
    await expect(page.getByRole('button', { name: 'Forget what it learned' })).toBeFocused();
    expect(await stored(page)).toMatchObject({ days: 8 });
    await page.getByRole('button', { name: 'Forget what it learned' }).click();
    await page.getByRole('button', { name: 'Yes, forget them' }).click();
    await expect(page.locator('#dz-said')).toHaveText('Forgotten. It starts again from today.');
    await expect(main).toHaveAttribute('data-forecast', 'learning');
    expect(await stored(page)).toMatchObject({ on: true, day: '', today: [0, 0], days: 0 });
    expect((await stored(page))!.seen.every((n) => n === 0)).toBe(true);
    await expect(page.locator('#dz-said')).toBeFocused();
    await expect(page.getByRole('button', { name: 'Forget what it learned' })).toHaveCount(0);
  });
});

test.describe('a phone that refuses storage', () => {
  test.use({ serviceWorkers: 'block' });
  test('it says it cannot learn, and shows no switch that would look on', async ({ page }) => {
    await page.addInitScript(() => { Storage.prototype.getItem = () => { throw new Error('blocked'); }; });
    await page.goto('/settings/dead-zone');
    const main = page.locator('main[data-screen-code="ST-17"]');
    await expect(main).toHaveAttribute('data-forecast', 'blocked');
    await expect(main).toContainText("This phone won't let the app keep notes, so it can't learn when your signal drops.");
    await expect(page.getByRole('switch')).toHaveCount(0);
    await clean(page);
  });
});

test.describe('no signal', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the page opens from the phone and shows what it learned', async ({ page, signal }) => {
    await page.goto('/better-man');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await expect.poll(() => page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-') && (await (await caches.open(k)).match('/settings/dead-zone'))) return true; return false; })).toBe(true);
    await seed(page);
    await page.waitForLoadState('networkidle');
    await signal.cut(page);
    await page.evaluate(() => { const a = document.createElement('a'); a.href = '/settings/dead-zone'; a.textContent = 'go'; document.body.append(a); a.click(); a.remove(); });
    const main = page.locator('main[data-screen-code="ST-17"]');
    await expect(main).toHaveAttribute('data-forecast', 'drops');
    await expect(main.getByRole('listitem')).toHaveText(['17:00 to 19:00']);
    await page.getByRole('switch', { name: 'Learn when my signal drops' }).click();
    await expect(page.locator('#dz-said')).toHaveText('Off. Your phone has stopped learning.');
  });
});
