import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

/**
 * a11y audit (CLAUDE.md §6): axe on EVERY screen — the 37 mock-up screens by deep link, the two
 * overlays, and every native page — at 320 px, with contrast computed by axe, not eyeballed.
 * Also: no horizontal overflow at 320 px (Tier-2). Anything axe finds fails the run unless it is
 * listed, with a reason, in config/a11y-known.v0.json — a known defect is reported, never hidden.
 * NOT covered here (listed, not claimed): large-font rendering, TalkBack, real devices.
 */
const MOCKUP_SCREENS = [
  'landing', 'role', 'popia', 'consent', 'avatar', 'home', 'composer', 'crisis', 'help', 'room', 'rooms',
  'rally', 'map', 'profile', 'member', 'search', 'saved', 'roomSettings', 'dms', 'dm', 'experts',
  'expertProfile', 'book', 'bigbro', 'notifs', 'learn', 'lesson', 'settings', 'privacy', 'pro1', 'pro2',
  'pro3', 'expert', 'session', 'health', 'mod', 'escalation'
];
const TARGETS: [string, string][] = [
  ...MOCKUP_SCREENS.map((s): [string, string] => [s, `/?screen=${s}`]),
  ['checkin overlay', '/?screen=home&overlay=checkin'],
  ['sticker overlay', '/?screen=room&overlay=sticker'],
  ['dm locked', '/?screen=dm&dm=locked'],
  ['/help', '/help'], ['/signin', '/signin'], ['/recover', '/recover'], ['/expert', '/expert'],
  ['/directory', '/directory'], ['/review (403 page)', '/review']
];
const known: { target: string; rule: string; reason: string }[] = JSON.parse(fs.readFileSync(new URL('../../config/a11y-known.v0.json', import.meta.url), 'utf8')).known;

test('axe + 320 px overflow on every screen', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const rows: string[] = [];
  const unexpected: string[] = [];
  let seen = 0;
  for (const [name, url] of TARGETS) {
    await page.goto(url);
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    const axe = await new AxeBuilder({ page }).analyze();
    seen++;
    const ids = axe.violations.map((v) => `${v.id}(${v.nodes.length})`);
    rows.push(`${name.padEnd(20)} ${overflow ? 'OVERFLOW' : 'fits   '} ${ids.join(' ') || '—'}`);
    if (overflow && !known.some((k) => k.target === name && k.rule === 'overflow-320')) unexpected.push(`${name}: horizontal overflow at 320 px`);
    for (const v of axe.violations) if (!known.some((k) => k.target === name && k.rule === v.id)) unexpected.push(`${name}: ${v.id} — ${v.help} (${v.nodes.length} node${v.nodes.length === 1 ? '' : 's'}; first: ${v.nodes[0]?.target?.join(' ') ?? '?'})`);
  }
  console.log(`\nA11Y SWEEP — ${seen} of ${TARGETS.length} targets, axe at 320 px\n` + rows.join('\n') + '\n');
  expect(seen).toBe(TARGETS.length);
  expect(unexpected, 'axe violations not listed in config/a11y-known.v0.json').toEqual([]);
});
