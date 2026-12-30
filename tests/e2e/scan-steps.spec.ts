import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';
import { TARGETS, STAFF_TARGETS, MODERATOR_TARGETS, signInAsSyntheticExpert, signInAsDemoModerator, type Target } from './targets';

/**
 * Scan steps (accessibility addendum v3.4, E2): for a man driving the phone with one switch, the
 * unit is not taps but focus stops. From every target, with the keyboard alone, how many Tab
 * presses until a help control has focus — then Enter must show the numbers. The count is
 * REPORTED, never compared to a number chosen in advance; only reachability is asserted.
 * A help control = the design's Help tab or goHelp button, the host badge, or any link to /help.
 */
const CAP = 200;
const isHelpControl = (page: Page) => page.evaluate(() => {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el === document.body) return false;
  if (el.matches('a[href="/help"], [data-action="goHelp"]')) return true;
  return el.matches('[data-action="tb.go"]') && /help/i.test(el.textContent ?? '');
});

async function measure(page: Page, t: Target): Promise<{ steps: number | 'unreachable'; shown: boolean }> {
  await page.goto(t.url);
  await page.waitForTimeout(150);
  // the numbers are already on screen (A8, the card): zero steps — nothing to reach
  if (await page.locator(NUMBERS).first().isVisible()) return { steps: 0, shown: true };
  for (let steps = 1; steps <= CAP; steps++) {
    await page.keyboard.press('Tab');
    if (await isHelpControl(page)) {
      await page.keyboard.press('Enter');
      // Enter may navigate to the card or open A8 in-app — wait for the numbers either way, and
      // let any navigation settle before the next target's goto
      const shown = await page.locator(NUMBERS).first().waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false);
      await page.waitForLoadState('load').catch(() => {});
      return { steps, shown };
    }
  }
  return { steps: 'unreachable', shown: false };
}

const table = (rows: [string, number | 'unreachable', boolean][]) => rows.map(([n, s, ok]) => `${n.padEnd(36)} ${String(s).padStart(11)}  ${ok ? 'numbers shown' : 'NUMBERS NOT SHOWN'}`).join('\n');

type Row = [string, number | 'unreachable', boolean];
/** F370: the list grew past what one test can walk on a slow machine, so it is walked in parts. Each target is in exactly one part. */
const PARTS = 3, part = (i: number) => TARGETS.filter((_, n) => n % PARTS === i);
async function walk(page: Page, what: string, list: Target[]) {
  await page.setViewportSize({ width: 320, height: 640 });
  const rows: Row[] = []; for (const t of list) { const r = await measure(page, t); rows.push([t.name, r.steps, r.shown]); }
  console.log(`\nSCAN STEPS TO HELP — Tab presses until a help control has focus, then Enter (cap ${CAP})\n— ${what} —\n${table(rows)}\n`);
  expect(rows).toHaveLength(list.length);
  expect(rows.filter(([, s, ok]) => s === 'unreachable' || !ok).map(([n, s]) => `${n}: ${s === 'unreachable' ? 'no help control reachable by keyboard' : 'Enter on the help control did not show the numbers'}`), 'help must be reachable by keyboard from every target').toEqual([]);
}
for (let i = 0; i < PARTS; i++) test(`keyboard scan steps to help, from every screen and page: part ${i + 1} of ${PARTS}`, async ({ page }) => {
  test.setTimeout(300_000); await walk(page, `men's screens and pages, part ${i + 1}`, part(i));
});
test('keyboard scan steps to help, from the pages for professionals; and to the first Claim button', async ({ page }) => {
  test.setTimeout(300_000); test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — staff pages were NOT measured'); await walk(page, 'professionals', STAFF_TARGETS);
  // H4: for the on-call expert, scan steps from the claim view's load to the first Claim button — reported, never targeted
  await page.goto('/expert');
  await page.waitForTimeout(150);
  const claims = await page.locator('button[aria-label^="Claim"]').count();
  let toClaim: number | 'unreachable' | 'no ticket' = claims ? 'unreachable' : 'no ticket';
  for (let steps = 1; claims && steps <= CAP; steps++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('aria-label')?.startsWith('Claim') ?? false)) { toClaim = steps; break; }
  }
  console.log(`SCAN STEPS TO CLAIM (H4) — from /expert load to the first Claim button: ${toClaim}${claims ? ` (${claims} ticket${claims === 1 ? '' : 's'} listed)` : ''}\n`);
});
test('keyboard scan steps to help, from the pages for moderators', async ({ page }) => {
  test.setTimeout(300_000); test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — staff pages were NOT measured'); await walk(page, 'moderators', MODERATOR_TARGETS);
});
