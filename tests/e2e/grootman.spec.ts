import { test, expect, type BrowserContext } from '@playwright/test';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L433 — the grootman flow, end to end in the browser: a man shares a goal from /goals (with his explicit consent), his
 * grootman sees it on /grootman, opens the man's page, co-signs it; the man sees the co-sign and can stop sharing. The
 * server logic is proven in tests/tier1/grootman.test.ts; this proves the UI wiring. A mentorship is set up directly
 * (the real roster is an ops task), as the demo seed does.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL);
test.skip(!HAVE_DB, 'grootman e2e needs the database');

/** sign up a member through the real API and keep the session cookie in this context */
async function signUp(ctx: BrowserContext, origin: string): Promise<string> {
  const handle = 'E_' + randomBytes(4).toString('hex');
  const r = await ctx.request.post(origin + '/api/auth/signup', {
    data: { handle, passphrase: 'correct horse battery staple', role: 'member', acks: [true, true, true], consents: [true, false, false, false] },
    headers: { origin } // the CSRF check, as the other specs do
  });
  expect(r.ok(), 'signup').toBeTruthy();
  return handle;
}
const idOf = async (op: pg.Pool, handle: string) =>
  (await op.query(`SELECT id FROM operational.accounts WHERE handle = $1`, [handle])).rows[0].id;

test('share a goal → grootman co-signs → the man sees it → he stops sharing', async ({ browser, baseURL, browserName }) => {
  const origin = baseURL!;
  const op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
  try {
    const manCtx = await browser.newContext();
    const grootCtx = await browser.newContext();
    const manHandle = await signUp(manCtx, origin);
    const grootHandle = await signUp(grootCtx, origin);
    // make the grootman the man's grootman (ops task; seeded directly)
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'e2e')`,
      [await idOf(op, manHandle), await idOf(op, grootHandle)]);

    // the man makes a goal (on his phone) and shares it
    const man = await manCtx.newPage();
    await man.goto(origin + '/goals');
    await man.getByRole('button', { name: 'Set a goal' }).click();
    await man.getByLabel('Body & fitness').check();
    await man.getByLabel('Your goal, in your own words').fill('Walk every morning');
    await man.getByLabel('When (a time or a place)').fill('before work');
    await man.getByLabel('I will (one tiny step)').fill('walk to the taxi rank');
    await man.getByRole('button', { name: 'Save my goal' }).click();
    await expect(man.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();
    await man.locator('details.share summary').first().click(); // opens the share form (a <details>, works without JS)
    await man.locator('input[name="consented"]').check();
    await man.getByRole('button', { name: 'Share this goal' }).click();
    await expect(man.getByRole('status')).toHaveText(/Shared with your grootman/); // the status line, not the goal's note
    // L436: the share list is re-read after the share (no reload): the note shows and the Share form is gone
    await expect(man.locator('.shared-note')).toContainText('Shared with your grootman.');
    await expect(man.locator('details.share')).toHaveCount(0);

    // the grootman sees his man and co-signs
    const groot = await grootCtx.newPage();
    await groot.goto(origin + '/grootman');
    await expect(groot.getByRole('heading', { name: 'Your men' })).toBeVisible();
    await groot.getByRole('link', { name: new RegExp(manHandle) }).click();
    await expect(groot.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();
    await expect(groot.getByText('When before work, I will walk to the taxi rank.')).toBeVisible();
    await groot.getByRole('button', { name: 'Co-sign this goal' }).click();
    await expect(groot.getByText('Co-signed.')).toBeVisible();

    // L436 (privacy): the /goals page as the SERVER sends it to him (with his cookie, after the share) holds none of his
    // words and not his handle — deterministic, no service-worker timing.
    const html = await (await manCtx.request.get(origin + '/goals')).text();
    expect(html).not.toContain('Walk every morning');
    expect(html).not.toContain(manHandle);
    // …and the copy the service worker KEEPS for a cold open is that page too. Every older kept copy (the install-time
    // precache, the visit before the share) is deleted first, so the only copy that can satisfy the check is the one
    // written AFTER the share. On a Chromium engine (desktop and Pixel) the kept copy must appear, or this proves nothing.
    await man.evaluate(async () => { for (const k of await caches.keys()) await (await caches.open(k)).delete('/goals'); });
    // the man reloads and sees the co-sign, then stops sharing
    await man.reload();
    await expect(man.getByText(/He co-signed it/)).toBeVisible();
    const keptGoals = () => man.evaluate(async () => { const r = await caches.match('/goals'); return r ? await r.text() : null; });
    if (browserName === 'chromium') await expect.poll(keptGoals, { timeout: 15_000 }).not.toBeNull();
    const kept = await keptGoals();
    if (kept !== null) {
      expect(kept).not.toContain('Walk every morning');
      expect(kept).not.toContain(manHandle);
    }
    await man.getByRole('button', { name: 'Stop sharing' }).click();
    await expect(man.getByText(/Stopped sharing/)).toBeVisible();
    // L436: the share list is re-read after the stop (no reload): the note is gone and Share is offered again
    await expect(man.locator('.shared-note')).toHaveCount(0);
    await expect(man.locator('details.share')).toHaveCount(1);
    // the grootman no longer sees the goal
    await groot.reload();
    await expect(groot.getByText('Walk every morning')).toHaveCount(0);

    await manCtx.close();
    await grootCtx.close();
  } finally {
    await op.end();
  }
});

test('a man with no grootman is told plainly, and nothing is shared', async ({ page, baseURL }) => {
  await signUp(page.context(), baseURL!);
  await page.goto('/goals');
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Skills & purpose').check();
  await page.getByLabel('Your goal, in your own words').fill('Learn a trade');
  await page.getByLabel('When (a time or a place)').fill('Saturday');
  await page.getByLabel('I will (one tiny step)').fill('watch one lesson');
  await page.getByRole('button', { name: 'Save my goal' }).click();
  // L436 gate: with no grootman the consent form is never offered; he is told plainly (the server still refuses a share
  // without one: tests/tier1/grootman.test.ts)
  await expect(page.getByText("Sharing a goal needs a grootman, and you don't have one set up yet.")).toBeVisible();
  await expect(page.locator('details.share')).toHaveCount(0);
});
