import { test, expect } from '@playwright/test';

/**
 * L122 — honest copy on the screens a demo shows (Amendment 02 Phase 4; MP #12; D-27; D-29; EE-M5; the 8 Nov
 * inventory's "false lines still on screen"). Written BEFORE the seams. Each line below states something that is not
 * true or not decided, or breaks a LOCKED rule:
 *   - "All current" — the crisis numbers were never re-checked by a person (§12.4);
 *   - "NPC" — no registered company name is recorded; never invent one;
 *   - "all three languages" — the app has five, and no full notice in any of them exists yet;
 *   - "Nothing you agree to here can be used against you" — a promise no one has checked;
 *   - "supervised weekly" — no supervision cadence is decided;
 *   - "Add a photo" — the LOCKED media rule allows no photos;
 *   - a 5/6-day streak — invented, and against the 17 Oct no-streaks decision;
 *   - "Sharp. See you tomorrow." after ANY mood — it said "Sharp" even after "Heavy".
 */
const FALSE_ON_SCREEN: [string, RegExp[]][] = [
  ['popia', [/\bNPC\b/, /three languages/i, /can be used against you/i,
    // L134 (N5, A2-P1-12): nothing is hosted; nothing deletes at 12 months; correcting his data is not built
    /hosting is in South Africa/i, /12 months after your last visit/i, /Read, correct/i]],
  ['privacy', [/\bNPC\b/]],
  ['notifs', [/All current/i]],
  ['roomSettings', [/supervised weekly/i]],
  ['composer', [/Add a photo/i]],
  ['home', [/\b[56] days\b/]],
  // L304 (operator, 10 Nov: no hours until a person confirms them by phone): A8's line under the help heading
  ['help', [/Free\. 24 hours/i, /\b24 hours\b/i]],
];

for (const [screen, lines] of FALSE_ON_SCREEN) {
  test(`no false line on ${screen}`, async ({ page }) => {
    await page.goto(`/?screen=${screen}`);
    await expect(page.locator('[data-screen-label]').first()).toBeVisible();
    const text = await page.locator('body').innerText();
    for (const re of lines) expect(text, `${screen} still shows ${re}`).not.toMatch(re);
  });
}

test('after a check-in the card does not call any mood "Sharp"', async ({ page }) => {
  // F40: only a check-in that was really saved says "Checked in", so he is signed in
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'hc_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.goto('/?screen=home&overlay=checkin');
  await page.locator('[data-action="m.pickAndClose"]').first().click(); // the heaviest face
  await page.locator('[data-action="back"]').first().click(); // #30: the help card comes first; the check-in card is behind it
  await expect(page.locator('body')).toContainText('Checked in. See you tomorrow.');
  await expect(page.locator('body')).not.toContainText('Sharp. See you tomorrow.');
});

test('the composer has no photo control at all', async ({ page }) => {
  await page.goto('/?screen=composer');
  await expect(page.locator('[data-screen-label]').first()).toBeVisible();
  await expect(page.locator('input[type="file"]:not([data-host="credential-picker"])')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /photo/i })).toHaveCount(0);
});
