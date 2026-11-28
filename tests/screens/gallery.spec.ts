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
 * Writes <SCREENS_OUT>/<screen-key>.png and <SCREENS_OUT>/index.json [{ screen, title, file }].
 */
const OUT = process.env.SCREENS_OUT ?? 'test-results/screens';

/** screen name → file-safe key, e.g. "/privacy/access (signed out)" → "privacy-access-signed-out" */
function screenKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'root';
}

type Row = { screen: string; title: string; file: string | null; note?: string };

async function shoot(page: Page, t: Target, rows: Row[]) {
  const file = `${screenKey(t.name)}.png`;
  try {
    await page.goto(t.url, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, file), animations: 'disabled', caret: 'hide' });
    rows.push({ screen: t.name, title: await page.title(), file });
  } catch (e) {
    rows.push({ screen: t.name, title: '', file: null, note: `not captured: ${(e as Error).message.split('\n')[0]}` });
  }
}

async function signedIn(browser: Browser, signIn: (p: Page) => Promise<unknown>, targets: Target[], rows: Row[], who: string) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme: 'light', ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  try {
    if (await signIn(page)) for (const t of targets) await shoot(page, t, rows);
    else for (const t of targets) rows.push({ screen: t.name, title: '', file: null, note: `not captured: ${who} sign-in unavailable` });
  } finally { await ctx.close(); }
}

test('a picture of every screen, 375 px, light mode', async ({ page, browser }) => {
  test.setTimeout(900_000); // ~60 pages plus three staff sign-ins (each may wait for a fresh 30-second code)
  fs.mkdirSync(OUT, { recursive: true });
  // two screens with one key would overwrite each other's picture silently
  const all = [...TARGETS, ...STAFF_TARGETS, ...MODERATOR_TARGETS, ...ADMIN_TARGETS].map((t) => screenKey(t.name));
  expect(all.filter((k, i) => all.indexOf(k) !== i), 'duplicate screen keys').toEqual([]);
  const rows: Row[] = [];
  for (const t of TARGETS) await shoot(page, t, rows);
  await signedIn(browser, (p) => signInAsSyntheticExpert(p), STAFF_TARGETS, rows, 'expert');
  await signedIn(browser, signInAsDemoModerator, MODERATOR_TARGETS, rows, 'moderator');
  await signedIn(browser, signInAsSyntheticAdmin, ADMIN_TARGETS, rows, 'admin');
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(rows, null, 2) + '\n');
  const missing = rows.filter((r) => !r.file);
  console.log(`SCREENS ${rows.length - missing.length}/${rows.length} captured${missing.map((m) => `\n  ${m.screen}: ${m.note}`).join('')}`);
  // every public screen must be pictured; a staff page that could not be signed into is listed, never hidden
  expect(missing.filter((m) => TARGETS.some((t) => t.name === m.screen)), 'public screens not captured').toEqual([]);
});
