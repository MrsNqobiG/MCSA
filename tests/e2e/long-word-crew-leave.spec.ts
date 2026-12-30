import { test, expect } from '@playwright/test';
import { settled } from './targets';

/** L1542: men name their crew, and a name can be one long word of up to 60 letters. On "Leave or move" all of it stays on a small phone's screen. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
const ID = '00000000-0000-4000-8000-000000000001', name = 'x'.repeat(60);
for (const scale of [1, 2]) test(`Leave or move a crew, 320 px, text at ${scale * 100}%: a crew name that is one long word is not cut off`, async ({ page }) => {
  await page.addInitScript((t) => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: t })), scale);
  const crew = { id: ID, name, theme: 'Fatherhood', sensitive: false, language: 'English', time: 'Weekday evenings', province: 'Gauteng', guide: 'A moderator guides this crew.', extraLine: null, code: 'SYNTH-42', smallCrew: true, huddle: null, goal: null, messages: [], older: false, heavyRead: false, me: { suggest: true, hideRow: false, muteNudges: false, wantsMove: false }, members: [{ handle: 'synthetic_me', me: true }] };
  await page.route(/\/api\/crews\//, (r) => r.fulfill({ json: { ok: true, crew } }));
  await page.goto(`/crews/${ID}/leave`); await expect(page.locator('.lede')).toHaveText(name); await settled(page);
  expect(await page.locator('.lede').evaluate((e) => ({ cut: e.scrollWidth > e.clientWidth + 1, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }))).toEqual({ cut: false, wide: 0 });
});
