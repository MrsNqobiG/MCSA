import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import { TARGETS, STAFF_TARGETS, MODERATOR_TARGETS, ADMIN_TARGETS, signInAsSyntheticExpert, signInAsDemoModerator, signInAsSyntheticAdmin, type Target } from './targets';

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
    // A screen eases in over 180 ms (opacity). Measured mid-way, every word on it fails contrast (mobile Safari in CI, Search, 19 nodes,
    // twice). The check is of the screen as it stands, so it waits for the page's own running animations to end.
    await page.evaluate(() => Promise.all(document.getAnimations().filter((x) => x.effect?.getComputedTiming().iterations !== Infinity).map((x) => x.finished.catch(() => null))));
    // F22: a note written for the builders never reaches a man's screen (staff pages may carry sign-off marks)
    if (TARGETS.some((t) => t.name === name)) for (const m of new Set((await page.locator('body').innerText()).match(/⟦[^⟧]*|Δ\d+|§\s?\d+|UNSIGNED|NEEDS-SOURCE|OPEN-OPERATOR|threshold OPEN|in this build/gi) ?? [])) unexpected.push(`${name}: builder note on screen: ${m}`);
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

// L77: one test per public target (not one test for all 49), so a slow engine is timed per page and a failure
// names its page. Firefox on Linux CI needed over 10 minutes for the single sweep (CI run 36980020815).
for (const t of TARGETS) {
  test(`axe + 320 px overflow: ${t.group} ${t.name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const rows: string[] = [], unexpected: string[] = [];
    await sweep(page, [t], rows, unexpected);
    console.log(`A11Y ${rows[0]}`);
    expect(unexpected, 'axe violations not listed in config/a11y-known.v0.json').toEqual([]);
  });
}

test('axe + 320 px overflow on the staff pages, signed in', async ({ page }) => {
  test.setTimeout(600_000); // two staff sign-ins (each may wait for a fresh 30-second code) and eight pages
  await page.setViewportSize({ width: 320, height: 640 });
  const staffRows: string[] = [], unexpected: string[] = [];
  if (await signInAsSyntheticExpert(page)) await sweep(page, STAFF_TARGETS, staffRows, unexpected);
  else staffRows.push('(no database — staff pages not audited signed in)');
  if (await signInAsDemoModerator(page)) await sweep(page, MODERATOR_TARGETS, staffRows, unexpected);
  else staffRows.push('(no SEED_MOD_PASSPHRASE — /moderate not audited signed in)');
  console.log(['', 'A11Y SWEEP — staff pages (signed in)', ...staffRows, ''].join('\n'));
  expect(staffRows, 'every staff page was audited signed in').toHaveLength(STAFF_TARGETS.length + MODERATOR_TARGETS.length);
  expect(unexpected, 'axe violations not listed in config/a11y-known.v0.json').toEqual([]);
});

// L351/L352: the admin pages, signed in as a synthetic admin (no admin is seeded; the helper makes one on the test database)
test('axe + 320 px overflow on the admin pages, signed in', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const rows: string[] = [], unexpected: string[] = [];
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE — the admin pages were NOT audited');
  // one synthetic hold, so the decryption monitor's release form is audited too, not only its empty state
  const { default: pg } = await import('pg');
  const c = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
  await c.connect();
  try { await c.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES (gen_random_uuid(), 'decrypt_rate', 21)`); } finally { await c.end(); }
  for (const t of ADMIN_TARGETS) {
    await sweep(page, [t], rows, unexpected);
    expect(new URL(page.url()).pathname, 'the sweep audited the admin page itself, not a redirect').toBe(new URL(t.url, 'http://x').pathname);
  }
  console.log(['', 'A11Y SWEEP — admin pages (signed in)', ...rows, ''].join('\n'));
  expect(rows, 'every admin page was audited signed in').toHaveLength(ADMIN_TARGETS.length);
  expect(unexpected, 'axe violations not listed in config/a11y-known.v0.json').toEqual([]);
});
