import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';
import { NUMBERS } from './lines';

/** G88 "Bring the man who looks like today to the fire" (operator, 25 Dec 2026: docs/design/fire-2026-12-25, "Check-in and
 *  rally"). One tap on Heavy is heavy-tap-help.spec.ts, unchanged. These are the other ways in, and taking a pick back. */
test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
const SHEET = '[data-screen-label="A9 Daily check-in"]';
const man = (page: Page, word: string) => page.locator(`${SHEET} [data-action="m.pickAndClose"]`, { hasText: word });
const stands = (page: Page) => page.locator('[data-at-the-fire]');
const save = (page: Page) => page.locator('[data-action="checkIn"]');
const saves = (page: Page) => { const sent: string[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/checkin') && r.method() === 'POST') sent.push(r.postDataJSON().moodId); }); return sent; };
async function join(page: Page) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'ck_' + Math.random().toString(36).slice(2, 9))).toBe(200);
}
const open = async (page: Page) => { await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home&overlay=checkin')]); await expect(page.locator(SHEET)).toBeVisible(); };
async function drag(page: Page, word: string, to: { x: number; y: number }) {
  const b = (await man(page, word).boundingBox())!, x = b.x + b.width / 2, y = b.y + 50;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y - 20, { steps: 3 }); await page.mouse.move(to.x, to.y, { steps: 6 }); await page.mouse.up();
}
const spot = async (page: Page) => { const b = (await page.locator(`${SHEET} .ground`).boundingBox())!; return { x: b.x + b.width * 0.32, y: b.y + b.height * 0.8 }; };

test('a tap brings him, another man takes his place, a second tap takes the pick back; only "Check in" saves', async ({ page }) => {
  await join(page); const sent = saves(page); await open(page);
  await expect(save(page)).toBeDisabled(); await expect(stands(page)).toHaveCount(0);
  await man(page, 'Low').click(); await expect(stands(page)).toHaveAttribute('data-at-the-fire', 'low');
  await expect(page.locator(`${SHEET} [role="status"]`)).toContainText('Low');
  await man(page, 'Sharp').click(); await expect(stands(page)).toHaveAttribute('data-at-the-fire', 'good');
  await expect(man(page, 'Low')).toHaveAttribute('aria-pressed', 'false');
  await man(page, 'Sharp').click(); await expect(stands(page)).toHaveCount(0); await expect(save(page)).toBeDisabled();
  await man(page, 'Okay').click(); await page.waitForTimeout(300); expect(sent).toEqual([]);
  await save(page).click(); await expect(page.locator(SHEET)).toHaveCount(0);
  await expect.poll(() => sent).toEqual(['okay']);
});

test('dragging him to the fire picks him; letting go anywhere else puts him back', async ({ page }) => {
  await open(page);
  const b = (await man(page, 'Okay').boundingBox())!;
  await drag(page, 'Okay', { x: b.x + 90, y: b.y + 80 }); await expect(stands(page)).toHaveCount(0);
  await drag(page, 'Okay', await spot(page)); await expect(stands(page)).toHaveAttribute('data-at-the-fire', 'okay');
  await drag(page, 'Strong', await spot(page)); await expect(stands(page)).toHaveAttribute('data-at-the-fire', 'strong');
  await man(page, 'Strong').click(); await expect(stands(page)).toHaveCount(0); // a tap right after a drag still counts
});

test('the keyboard: arrows move between the men, Enter or Space picks, and passing Heavy opens nothing', async ({ page }) => {
  await open(page);
  await man(page, 'Low').focus();
  await page.keyboard.press('ArrowLeft'); await expect(man(page, 'Heavy')).toBeFocused();
  await page.keyboard.press('ArrowLeft'); await expect(man(page, 'Strong')).toBeFocused();
  await expect(page.locator(SHEET)).toBeVisible(); await expect(stands(page)).toHaveCount(0);
  await page.keyboard.press('Enter'); await expect(stands(page)).toHaveAttribute('data-at-the-fire', 'strong');
  await page.keyboard.press('Space'); await expect(stands(page)).toHaveCount(0);
});

for (const [how, go] of [
  ['dragged to the fire', async (page: Page) => drag(page, 'Heavy', await spot(page))],
  ['picked with the keyboard', async (page: Page) => { await man(page, 'Heavy').focus(); await page.keyboard.press('Enter'); }]
] as const) test(`Heavy ${how}: the numbers at once, and the check-in is saved, with no "Check in" in between`, async ({ page }) => {
  await join(page); const sent = saves(page); await open(page); await page.waitForTimeout(600);
  await go(page);
  await expect(page.locator(NUMBERS).first()).toBeInViewport({ ratio: 1, timeout: 1500 });
  await expect.poll(() => sent).toEqual(['heavy']);
});

test('"Not today" saves nothing, whatever stands at the fire', async ({ page }) => {
  await join(page); const sent = saves(page); await open(page);
  await man(page, 'Strong').click(); await page.locator(`${SHEET} [data-action="closeOverlay"]`).click();
  await expect(page.locator(SHEET)).toHaveCount(0); await page.waitForTimeout(400); expect(sent).toEqual([]);
});

for (const [name, mode, reduced] of [['Offline-ready', 'offline', false], ['Battery saver', 'saver', false], ['reduced motion', '', true]] as const)
  test(`${name}: ${name === 'Offline-ready' ? 'no photograph' : 'nothing moves'}, and he still stands there`, async ({ page }) => {
    const got: string[] = []; page.on('request', (r) => got.push(new URL(r.url()).pathname));
    if (mode) await page.addInitScript((m) => localStorage.setItem('mcsa.mode.v1', m), mode);
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page); await page.waitForTimeout(700); await man(page, 'Strong').click(); await expect(stands(page)).toBeVisible();
    if (mode) expect(got.filter((g) => g.startsWith('/look/'))).toEqual([]);
    if (name !== 'Offline-ready') {
      await expect(page.locator(`${SHEET} [data-fire]`)).toHaveAttribute('data-fire', 'still');
      expect(await stands(page).evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
    }
  });

// At 200% on a 320 px phone the tab bar behind is wider than the phone (on main, the Crisis builder's), so Home can be pushed 27 px sideways.
test('text at 200%: when the page behind is pushed sideways, the check-in stays where he can read it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: 2 })));
  await page.goto('/?screen=home'); await page.locator('[data-action="openCheckin"]').first().waitFor();
  const push = () => page.evaluate(() => { const box = document.querySelector('.tabbar')!.parentElement!; box.scrollLeft = 99; });
  await push(); await page.locator('[data-action="openCheckin"]').first().evaluate((b: HTMLElement) => b.click()); await expect(page.locator(SHEET)).toBeVisible();
  const left = () => page.locator(SHEET).evaluate((e) => Math.round(e.getBoundingClientRect().left));
  await expect.poll(left).toBe(0);
  await push(); await expect.poll(left).toBe(0);
});

for (const [theme, width, height, text, mode] of [['light', 320, 568, 1, 'best'], ['dark', 320, 640, 2, 'offline'], ['light', 390, 844, 1.5, 'saver']] as const)
  test(`${theme}, ${width}x${height}, text at ${text * 100}%: nothing is cut off, everything can be reached, axe finds nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    await open(page); await man(page, 'Low').click(); await settled(page); await page.waitForTimeout(500);
    expect(await page.locator(SHEET).evaluate((root) => { const w = document.documentElement.clientWidth, out: string[] = [];
      for (const e of root.querySelectorAll<HTMLElement>('button, .told *, .lk-title, p')) { const b = e.getBoundingClientRect(); if (b.left < -1 || b.right > w + 1 || !e.matches('.f') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('cut: ' + e.textContent?.trim()); if (e.matches('button') && (b.height < 47.5 || b.width < 47.5)) out.push(`small ${b.width}x${b.height} ${e.textContent}`); } 
      for (const e of root.querySelectorAll('.men img')) { const b = e.getBoundingClientRect(); if (b.left < 0 || b.right > w) out.push('a man off the side'); } return out; })).toEqual([]);
    if (text === 1) await expect(page.locator(`${SHEET} [data-action="closeOverlay"]`)).toBeInViewport({ ratio: 1 }); // "Not today" is always there
    expect((await new AxeBuilder({ page }).include(SHEET).analyze()).violations.map((x) => x.id + ' ' + x.nodes[0]?.target)).toEqual([]);
    await save(page).scrollIntoViewIfNeeded(); await save(page).click(); await expect(page.locator(SHEET)).toHaveCount(0);
  });
