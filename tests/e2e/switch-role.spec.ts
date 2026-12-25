import { test, expect, type Page } from '@playwright/test';

/**
 * L416 (WCAG 4.1.2; session 1's open item 8; TalkBack plan J3): the consent switches (A2b, S2) and the room switches
 * (A18) are announced as switches with their state; A2's tick boxes as checkboxes. Checked against values that do not
 * come from the same template binding: the design's own starting values, and, signed in, the server's consents.
 */
const CONSENT = '[data-action="c.toggle"][role="switch"]';
const states = (page: Page, sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => e.getAttribute('aria-checked')));

test('A2b signed out: four consent switches, named by their titles, starting as the design sets them', async ({ page }) => {
  await page.goto('/?screen=consent');
  expect(await states(page, CONSENT)).toEqual(['true', 'true', 'false', 'false']); // logic.js: consents [true, true, false, false]
  for (const s of await page.locator(CONSENT).all()) {
    // R10 restyle: the switch title is now a <b> inside .tx (was an inline font-weight:600 div). Locator update only.
    const name = await s.evaluate((e) => e.querySelector('.tx b')?.textContent?.trim() ?? '');
    expect(name.length).toBeGreaterThan(3);
    await expect(s).toHaveAccessibleName(new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))); // the title comes first, no glyph letter
  }
  // tapping the third (off) switch turns it on, and only it
  await page.locator(CONSENT).nth(2).click();
  expect(await states(page, CONSENT)).toEqual(['true', 'true', 'true', 'false']);
});

test('A2 signed out: three tick boxes are checkboxes, unticked until he ticks one', async ({ page }) => {
  await page.goto('/?screen=popia');
  const boxes = page.locator('[data-action="pc.toggle"][role="checkbox"]');
  expect(await states(page, '[data-action="pc.toggle"][role="checkbox"]')).toEqual(['false', 'false', 'false']);
  await boxes.first().click();
  await expect(boxes.first()).toHaveAttribute('aria-checked', 'true');
});

test('A18: the room switches start as the design sets them', async ({ page }) => {
  await page.goto('/?screen=roomSettings');
  await expect.poll(() => states(page, '[data-action="rs.toggle"][role="switch"]')).toEqual(['true', 'false', 'true', 'true']); // logic.js roomToggles
});

test('S2 signed in: what a screen reader hears matches what the server holds, before and after a tap', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, true, false] }) })).status, 'sw_' + Math.random().toString(36).slice(2, 10));
  expect(status).toBe(200);
  const server = async () => (await (await page.request.get('/api/consent')).json()).consents as Record<string, boolean>;
  const order = ['app_experience', 'crisis_features', 'research', 'messages'];
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]);
  const before = await server();
  expect(before.research, 'the server differs from the design defaults, so a match proves the page read the server').toBe(true);
  // the page re-reads his consents after the session check: wait until it shows them, then compare exactly
  await expect.poll(async () => (await states(page, CONSENT)).join()).toBe(order.map((k) => String(before[k] === true)).join());
  await page.locator(CONSENT).nth(2).click(); // research
  await expect.poll(async () => (await server()).research).toBe(!before.research);
  expect(await states(page, CONSENT)).toEqual(order.map((k) => String(k === 'research' ? !before[k] : before[k] === true)));
});
