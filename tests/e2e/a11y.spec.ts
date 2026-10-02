import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import { TARGETS, STAFF_TARGETS, MODERATOR_TARGETS, signInAsSyntheticExpert, signInAsDemoModerator, type Target } from './targets';

/**
 * a11y audit (CLAUDE.md §6; accessibility addendum v3.4 A1 + H1): axe on EVERY screen — the 37
 * mock-up screens by deep link, the overlays/variants, every native page, and the two staff
 * pages signed in — at 320 px, with contrast computed by axe, not eyeballed. Also: no horizontal
 * overflow at 320 px (Tier-2). Anything axe finds fails the run unless it is listed, with a
 * reason, in config/a11y-known.v0.json — a known defect is reported, never hidden.
 * NOT covered here (listed, not claimed): large-font rendering, TalkBack, real devices.
 */
const known: { target: string; rule: string; reason: string }[] = JSON.parse(fs.readFileSync(new URL('../../config/a11y-known.v0.json', import.meta.url), 'utf8')).known;

async function sweep(page: Page, targets: Target[], rows: string[], unexpected: string[]) {
  for (const { name, url } of targets) {
    await page.goto(url);
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    // G2 (gap report, 30 Sep): axe-core ships its WCAG 2.2 SC 2.5.8 rule (`target-size`, 24×24 CSS px
    // or enough spacing) turned OFF; with the defaults it never ran. It is switched on here, on top of
    // every default rule.
    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    const ids = axe.violations.map((v) => `${v.id}(${v.nodes.length})`);
    rows.push(`${name.padEnd(36)} ${overflow ? 'OVERFLOW' : 'fits   '} ${ids.join(' ') || '—'}`);
    if (overflow && !known.some((k) => k.target === name && k.rule === 'overflow-320')) unexpected.push(`${name}: horizontal overflow at 320 px`);
    for (const v of axe.violations) if (!known.some((k) => k.target === name && k.rule === v.id)) unexpected.push(`${name}: ${v.id} — ${v.help} (${v.nodes.length} node${v.nodes.length === 1 ? '' : 's'}; first: ${v.nodes[0]?.target?.join(' ') ?? '?'})`);
  }
}

test('axe + 320 px overflow on every screen, page and staff page', async ({ page }) => {
  // L77: axe on 49 targets takes longer on Firefox than on Chromium (31-minute local run); 10 minutes stays
  // a bound — a hung page still fails — without failing an engine for being slower
  test.setTimeout(600_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const rows: string[] = [], staffRows: string[] = [], unexpected: string[] = [];
  await sweep(page, TARGETS, rows, unexpected);
  if (await signInAsSyntheticExpert(page)) await sweep(page, STAFF_TARGETS, staffRows, unexpected);
  else staffRows.push('(no database — staff pages not audited signed in)');
  if (await signInAsDemoModerator(page)) await sweep(page, MODERATOR_TARGETS, staffRows, unexpected);
  else staffRows.push('(no SEED_MOD_PASSPHRASE — /moderate not audited signed in)');
  const grp = (g: Target['group']) => rows.filter((r) => TARGETS.find((t) => t.name === r.slice(0, 36).trimEnd())?.group === g);
  console.log(`\nA11Y SWEEP — ${rows.length + staffRows.length} targets, axe at 320 px\n— mock-up screens —\n${grp('mock-up').join('\n')}\n— native pages —\n${grp('native').join('\n')}\n— staff pages (signed in) —\n${staffRows.join('\n')}\n`);
  expect(rows).toHaveLength(TARGETS.length);
  expect(unexpected, 'axe violations not listed in config/a11y-known.v0.json').toEqual([]);
});
