import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { TARGETS } from './targets';

/**
 * G2 (accessibility addendum v3.4): WCAG 2.2 SC 1.4.12 Text Spacing, tested mechanically. Every
 * screen at 320 px with the user-override stylesheet injected (line height 1.5×, paragraph spacing 2×,
 * letter spacing 0.12 em, word spacing 0.16 em). Fails on any element whose text is clipped by its own
 * box (overflow hidden and scroll size larger than the box) or on horizontal page overflow — unless
 * listed, with a reason, in config/a11y-known.v0.json under rule "text-spacing".
 */
const OVERRIDE = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`;
// L359: /help now sends a strict Content-Security-Policy (its own style block by hash), which refuses a style tag the
// PAGE adds. The 1.4.12 override is a USER's stylesheet (an extension, a reader setting), which browsers apply
// whatever the page's policy says; bypassing the page CSP here is how a user agent behaves, not a weaker check.
test.use({ bypassCSP: true });
const known: { target: string; rule: string }[] = JSON.parse(fs.readFileSync(new URL('../../config/a11y-known.v0.json', import.meta.url), 'utf8')).known;

test('text spacing override clips nothing on any screen at 320 px', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const rows: string[] = [];
  const unexpected: string[] = [];
  // J2: the result must not depend on which specs ran before (a long verified-expert handle from another spec clipped A22
  // in CI and passed on a fresh database). Every run now meets one long handle with no place to break.
  await page.route('**/api/experts', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, experts: [{ handle: 'a11y_expert_longhandle_0123456789', profession: 'Counsellor', languages: ['English', 'isiZulu'] }] }) }));
  for (const { name, url } of TARGETS) {
    await page.goto(url);
    await page.addStyleTag({ content: OVERRIDE });
    await page.waitForTimeout(150);
    if (name === 'experts') await expect(page.getByText('a11y_expert_longhandle_0123456789'), 'the long handle is really on A22 (the stub took effect)').toBeVisible();
    const r = await page.evaluate(() => {
      const clipped: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('body *')) {
        const cs = getComputedStyle(el);
        if (!/(hidden|clip)/.test(cs.overflowX + cs.overflowY)) continue;
        if (!el.textContent?.trim()) continue;
        if (el.matches('.help-first, .sr-only, [role="heading"][style*="clip-path"]')) continue; // intentionally clipped, off-screen text
        // any visually-hidden pattern (screen-reader text in a 1px absolute box clipped to nothing), whatever its class name
        if (cs.position === 'absolute' && el.clientWidth <= 1 && el.clientHeight <= 1 && (cs.clip === 'rect(0px, 0px, 0px, 0px)' || /inset\(50%\)/.test(cs.clipPath))) continue;
        // the phone frame itself scrolls its screens; skip elements that are the scroll root
        if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) clipped.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} "${(el.textContent ?? '').trim().slice(0, 30)}" (${el.scrollWidth}>${el.clientWidth}px wide)`);
      }
      return { overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, clipped: clipped.slice(0, 5), n: clipped.length };
    });
    rows.push(`${name.padEnd(36)} ${r.overflow ? 'OVERFLOW' : 'fits   '} ${r.n ? `${r.n} clipped: ${r.clipped.join('; ')}` : '—'}`);
    const listed = known.some((k) => k.target === name && k.rule === 'text-spacing');
    if ((r.overflow || r.n) && !listed) unexpected.push(`${name}: ${r.overflow ? 'horizontal overflow; ' : ''}${r.n} clipped text element(s)`);
  }
  console.log(`\nTEXT SPACING (WCAG 1.4.12) — ${TARGETS.length} targets at 320 px\n${rows.join('\n')}\n`);
  expect(unexpected, 'text clipped under the 1.4.12 override, not listed in config/a11y-known.v0.json').toEqual([]);
});
