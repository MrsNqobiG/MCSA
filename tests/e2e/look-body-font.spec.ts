import { test, expect } from '@playwright/test';
import { settled } from './targets';

/** L1119: every page whose words take --lk-body, on a small phone, at normal and at 200% text: the font is really DM Sans, nothing is
 *  wider than the phone, no button's words are cut off, and no button is under 48 by 48. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
const PAGES = ['/avatar/gallery', '/profile/avatar', '/profile/days', '/profile/milestones', '/profile/preview', '/wins', '/wins/new', '/events', '/events/linkups/new', '/webinars', '/shoutouts', '/shoutouts/new',
  '/pass-it-down', '/milestones/first-post', '/settings/area', '/appeals/new', '/messages/notices', '/challenges/leaderboard', '/lock/pin', '/majita/week', '/posts/report', '/?screen=home'];
const faults = () => {
  const out: string[] = [], wide = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > wide) out.push(`the page is ${document.documentElement.scrollWidth} wide`);
  for (const b of document.querySelectorAll<HTMLElement>('main button, main .lk-btn, main .chip, main select, .phone button')) {
    const r = b.getBoundingClientRect(), s = getComputedStyle(b);
    if (!r.width || s.visibility === 'hidden' || r.width <= 2) continue;
    const words = (b.textContent ?? '').trim().slice(0, 40);
    // a switch is drawn smaller than it can be pressed: what counts is where a finger on it lands
    let high = r.height; if (b.getAttribute('role') === 'switch' && high < 48) { b.scrollIntoView({ block: 'center' }); const q = b.getBoundingClientRect(), x = q.left + q.width / 2, m = q.top + q.height / 2; if ([m - 23, m + 23].every((y) => b.contains(document.elementFromPoint(x, y)))) high = 48; }
    if (Math.round(r.width) < 48 || Math.round(high) < 48) out.push(`${words}: ${Math.round(r.width)} by ${Math.round(r.height)}`);
    if (b.tagName !== 'SELECT' && b.scrollWidth > b.clientWidth + 1 && s.overflowX !== 'auto') out.push(`${words}: cut off`);
    if (r.right > wide + 1 || r.left < -1 || [...b.querySelectorAll('span')].some((c) => c.getBoundingClientRect().right > wide + 1)) out.push(`${words}: off the edge`);
  }
  return out;
};
for (const scale of [1, 2]) test(`320 px, text at ${scale * 100}%`, async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  await page.goto('/help');
  const plain = await page.locator('body').evaluate((b) => getComputedStyle(b).fontFamily);
  expect(plain).not.toContain('DM Sans');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'bf_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.evaluate((t) => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: t })), scale);
  const found: Record<string, string[]> = {};
  for (const url of PAGES) {
    await page.goto(url); await page.waitForLoadState('networkidle'); await settled(page);
    const f = await page.evaluate(faults); if (f.length) found[url] = f;
  }
  expect(found).toEqual({});
  await page.goto('/avatar/gallery');
  expect(await page.locator('.chip').first().evaluate((c) => getComputedStyle(c).fontFamily)).toContain('DM Sans');
});
