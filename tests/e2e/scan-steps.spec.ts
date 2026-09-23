import { test, expect, type Page } from '@playwright/test';
import { TARGETS, STAFF_TARGETS, MODERATOR_TARGETS, signInAsSyntheticExpert, signInAsDemoModerator, type Target } from './targets';

/**
 * Scan steps (accessibility addendum v3.4, E2): for a man driving the phone with one switch, the
 * unit is not taps but focus stops. From every target, with the keyboard alone, how many Tab
 * presses until a help control has focus — then Enter must show the numbers. The count is
 * REPORTED, never compared to a number chosen in advance; only reachability is asserted.
 * A help control = the design's Help tab or goHelp button, the host badge, or any link to /help.
 */
const CAP = 200;
const NUMBERS = 'a[href="tel:0800567567"]';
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

test('keyboard scan steps to help, from every screen and page', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 320, height: 640 });
  const rows: [string, number | 'unreachable', boolean][] = [];
  for (const t of TARGETS) { const r = await measure(page, t); rows.push([t.name, r.steps, r.shown]); }
  const staff: [string, number | 'unreachable', boolean][] = [];
  if (await signInAsSyntheticExpert(page)) for (const t of STAFF_TARGETS) { const r = await measure(page, t); staff.push([t.name, r.steps, r.shown]); }
  else staff.push(['(no database — staff pages not measured)', 0, true]);
  if (await signInAsDemoModerator(page)) for (const t of MODERATOR_TARGETS) { const r = await measure(page, t); staff.push([t.name, r.steps, r.shown]); }
  console.log(`\nSCAN STEPS TO HELP — Tab presses until a help control has focus, then Enter (cap ${CAP})\n— mock-up screens —\n` + table(rows.filter((r) => TARGETS.find((t) => t.name === r[0])?.group === 'mock-up')) + `\n— native pages —\n` + table(rows.filter((r) => TARGETS.find((t) => t.name === r[0])?.group === 'native')) + `\n— staff pages (signed in) —\n` + table(staff) + '\n');
  // H4: for the on-call expert, scan steps from the claim view's load to the first Claim button — reported, never targeted
  if (await signInAsSyntheticExpert(page)) {
    await page.goto('/expert');
    await page.waitForTimeout(150);
    const claims = await page.locator('button[aria-label^="Claim"]').count();
    let toClaim: number | 'unreachable' | 'no ticket' = claims ? 'unreachable' : 'no ticket';
    for (let steps = 1; claims && steps <= CAP; steps++) {
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('aria-label')?.startsWith('Claim') ?? false)) { toClaim = steps; break; }
    }
    console.log(`SCAN STEPS TO CLAIM (H4) — from /expert load to the first Claim button: ${toClaim}${claims ? ` (${claims} ticket${claims === 1 ? '' : 's'} listed)` : ''}\n`);
  }
  const failed = [...rows, ...staff].filter(([, s, ok]) => s === 'unreachable' || !ok).map(([n, s, ok]) => `${n}: ${s === 'unreachable' ? 'no help control reachable by keyboard' : ok ? '' : 'Enter on the help control did not show the numbers'}`);
  expect(failed, 'help must be reachable by keyboard from every target').toEqual([]);
});
