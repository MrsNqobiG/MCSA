import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled } from './targets';

/** The kit's sheet, yes-or-no box and switch (L1161): what a thumb, a keyboard and a screen reader meet, on two real pages. Help stays one tap away over both. */
test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });
const SHEET = { page: '/profile/man-power', by: 'Man Power', role: 'dialog', name: 'Switch Man Power off?', says: "Keep what you have for later, or clear it. Cleared Man Power can't come back.", stay: 'Leave it on' } as const;
const BOX = { page: '/messages/receipts', by: "Show when I've read messages", role: 'alertdialog', name: 'Turn off read receipts?', says: "Brothers won't see when you've read their messages. You won't see when they've read yours.", stay: 'Keep on' } as const;
type One = typeof SHEET | typeof BOX;
const sent: string[] = [];
async function open(page: Page, k: One) {
  sent.length = 0;
  await page.route(/\/api\/(dm\/receipts|man-power)/, (r) => {
    if (r.request().method() === 'PATCH') { sent.push(r.request().postData() ?? ''); return r.fulfill({ json: { ok: true } }); }
    return r.fulfill({ json: r.request().url().includes('man-power') ? { ok: true, manPower: { on: true, paused: false, total: 12, todayFull: false, recent: [] } } : { ok: true, me: '99999999-9999-4999-8999-999999999999', on: true } });
  });
  await page.goto(k.page); const by = page.getByRole('switch', { name: k.by }); await expect(by).toBeChecked(); await settled(page);
  await by.click();
  const box = page.getByRole(k.role, { name: k.name }); await expect(box).toBeVisible();
  await expect.poll(() => box.evaluate((e) => e.contains(document.activeElement))).toBe(true);
  return box;
}
for (const k of [SHEET, BOX] as const) {
  test(`${k.role}: a tap on help goes to help, with the box open`, async ({ page }) => {
    await open(page, k);
    await page.evaluate(() => scrollTo(0, 0)); // on a long page it has gone off the top
    const help = page.locator('a[href="/help"]:visible').first(), at = (await help.boundingBox())!;
    await page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2);
    await page.waitForURL('**/help', { timeout: 8000 });
  });
  test(`${k.role}: named, described, keeps the keyboard, closes on Escape and gives the focus back; the page behind does not scroll`, async ({ page }) => {
    const box = await open(page, k);
    await expect(box).toHaveAttribute('aria-modal', 'true'); await expect(box).toHaveAccessibleDescription(k.says);
    for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) { await page.keyboard.press(key); expect(await box.evaluate((e) => e.contains(document.activeElement)), key).toBe(true); }
    await page.evaluate(() => { document.body.style.minHeight = '3000px'; }); const at = await page.evaluate(() => scrollY); await page.mouse.move(160, 90); await page.mouse.wheel(0, 600); await page.waitForTimeout(200); expect(await page.evaluate(() => scrollY)).toBe(at);
    await settled(page); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    await page.keyboard.press('Escape'); await expect(box).toHaveCount(0); expect(sent).toEqual([]);
    await expect(page.getByRole('switch', { name: k.by })).toBeFocused();
    await page.mouse.wheel(0, 600); await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(at);
  });
}
test('a tap beside it closes the sheet; the yes-or-no box waits for an answer', async ({ page }) => {
  const sheet = await open(page, SHEET); await page.touchscreen.tap(20, 90); await expect(sheet).toHaveCount(0); expect(sent).toEqual([]);
  const box = await open(page, BOX); await page.touchscreen.tap(20, 90); await page.waitForTimeout(300); await expect(box).toBeVisible();
  await box.getByRole('button', { name: BOX.stay }).click(); await expect(box).toHaveCount(0); expect(sent).toEqual([]);
  await page.getByRole('switch', { name: BOX.by }).click(); await box.getByRole('button', { name: 'Turn off' }).click(); await expect(box).toHaveCount(0); await expect.poll(() => sent.length).toBe(1);
});
test('the X closes the sheet, and the focus goes back', async ({ page }) => {
  const sheet = await open(page, SHEET); await sheet.getByRole('button', { name: 'Close' }).click(); await expect(sheet).toHaveCount(0); await expect(page.getByRole('switch', { name: SHEET.by })).toBeFocused();
});
test('the switch: by its words, by Space and by Enter; it says its name, its note and its state', async ({ page }) => {
  await page.goto('/ask-expert'); await settled(page);
  const s = page.getByRole('switch').first(); test.skip(await s.count() === 0, 'no switch here');
  const id = await s.getAttribute('id'), was = await s.isChecked(), now = async (on: boolean) => { await expect(s).toBeChecked({ checked: on }); };
  expect(await s.getAttribute('aria-describedby')).toBeTruthy();
  await page.locator(`label[for="${id}"]`).click(); await now(!was); await s.focus(); await page.keyboard.press('Space'); await now(was); await page.keyboard.press('Enter'); await now(!was);
});
