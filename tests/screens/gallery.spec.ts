import { test, expect, type Page, type Browser } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
  TARGETS, STAFF_TARGETS, MODERATOR_TARGETS, ADMIN_TARGETS, type Target,
  signInAsSyntheticExpert, signInAsDemoModerator, signInAsSyntheticAdmin
} from '../e2e/targets';

/**
 * L904 (operator via supervisor, 28 Nov: "the operator wants to SEE the product as it's built"): a picture of every
 * screen after each CI push — 375 px, light mode, viewport only, PNG — on the synthetic demo database (no real data).
 * Uses the same target list as the accessibility sweep (tests/e2e/targets.ts), so a new screen there is pictured here.
 * Not part of the test suite (its own config: playwright.screens.config.ts): a picture proves nothing about behaviour.
 * Writes <SCREENS_OUT>/<screen-key>.png and <SCREENS_OUT>/index.json [{ screen, title, file, status, finalPath, note? }].
 * L904b (quality gate): every row says what the server answered and where the page ended up, so a picture of an error
 * or a redirect is never presented as the named screen; index.json is written whatever happens; in CI a staff page that
 * could not be pictured fails the step too (listed in index.json, never hidden).
 */
const OUT = process.env.SCREENS_OUT ?? 'test-results-screens/out';

/** screen name → file-safe key, e.g. "/privacy/access (signed out)" → "privacy-access-signed-out" */
function screenKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'root';
}

type Row = { screen: string; title: string; file: string | null; status?: number; finalPath?: string; note?: string };

/** the targets the a11y sweep visits signed out on purpose, to see the refusal page */
const expectsRefusal = (t: Target) => t.name.includes('403 page');

async function shoot(page: Page, t: Target, rows: Row[]) {
  const file = `${screenKey(t.name)}.png`;
  try {
    const res = await page.goto(t.url, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const status = res?.status();
    const finalPath = new URL(page.url()).pathname;
    const wantPath = new URL(t.url, 'https://x').pathname;
    // a server error is not a picture of the screen: no file, so it counts as not captured
    if (status !== undefined && status >= 500) { rows.push({ screen: t.name, title: '', file: null, status, finalPath, note: `not captured: HTTP ${status}` }); return; }
    await page.screenshot({ path: path.join(OUT, file), animations: 'disabled', caret: 'hide' });
    const note = finalPath !== wantPath ? `shows ${finalPath}, not ${wantPath} (redirected)`
      : status !== undefined && status >= 400 && !expectsRefusal(t) ? `HTTP ${status}` : undefined;
    rows.push({ screen: t.name, title: await page.title(), file, status, finalPath, ...(note ? { note } : {}) });
  } catch (e) {
    rows.push({ screen: t.name, title: '', file: null, note: `not captured: ${(e as Error).message.split('\n')[0]}` });
  }
}

async function signedIn(browser: Browser, signIn: (p: Page) => Promise<unknown>, targets: Target[], rows: Row[], who: string) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme: 'light', ignoreHTTPSErrors: true });
  ctx.setDefaultNavigationTimeout(30_000);
  ctx.setDefaultTimeout(30_000);
  const page = await ctx.newPage();
  try {
    let ok = false;
    let why = `${who} sign-in unavailable`;
    try { ok = !!(await signIn(page)); } catch (e) { why = `${who} sign-in failed: ${(e as Error).message.split('\n')[0]}`; }
    if (ok) for (const t of targets) await shoot(page, t, rows);
    else for (const t of targets) rows.push({ screen: t.name, title: '', file: null, note: `not captured: ${why}` });
  } finally { await ctx.close(); }
}

test('a picture of every screen, 375 px, light mode', async ({ page, browser }) => {
  test.setTimeout(900_000); // ~65 pages plus three staff sign-ins (each may wait for a fresh 30-second code)
  fs.mkdirSync(OUT, { recursive: true });
  const all = [...TARGETS, ...STAFF_TARGETS, ...MODERATOR_TARGETS, ...ADMIN_TARGETS];
  // two screens with one key would overwrite each other's picture silently
  const keys = all.map((t) => screenKey(t.name));
  expect(keys.filter((k, i) => keys.indexOf(k) !== i), 'duplicate screen keys').toEqual([]);
  const rows: Row[] = [];
  try {
    for (const t of TARGETS) await shoot(page, t, rows);
    await signedIn(browser, (p) => signInAsSyntheticExpert(p), STAFF_TARGETS, rows, 'expert');
    await signedIn(browser, signInAsDemoModerator, MODERATOR_TARGETS, rows, 'moderator');
    await signedIn(browser, signInAsSyntheticAdmin, ADMIN_TARGETS, rows, 'admin');
  } finally {
    // whatever happened, publish what was pictured, and say what was not
    fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(rows, null, 2) + '\n');
    const flagged = rows.filter((r) => r.note);
    console.log(`SCREENS ${rows.filter((r) => r.file).length}/${all.length} captured${flagged.map((m) => `\n  ${m.screen}: ${m.note}`).join('')}`);
  }
  expect(rows.map((r) => r.screen), 'every target has a row').toEqual(all.map((t) => t.name));
  // every public screen must be pictured; in CI every staff page too (CI sets the demo moderator passphrase)
  const mustHave = (r: Row) => !!process.env.CI || TARGETS.some((t) => t.name === r.screen);
  expect(rows.filter((r) => !r.file && mustHave(r)).map((r) => `${r.screen}: ${r.note}`), 'screens not captured').toEqual([]);
  // L904c: in CI a staff page that was redirected (e.g. to sign-in) pictured the wrong page; that is not a capture
  const staff = (r: Row) => !TARGETS.some((t) => t.name === r.screen);
  if (process.env.CI) expect(rows.filter((r) => staff(r) && r.note).map((r) => `${r.screen}: ${r.note}`), 'staff pages pictured as something else').toEqual([]);
});
