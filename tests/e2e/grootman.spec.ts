import { test, expect, type BrowserContext } from '@playwright/test';
import { pressInView } from './targets';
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

test('share a goal → grootman co-signs → the man sees it → he stops sharing', async ({ browser, baseURL }) => {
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
    await pressInView(man.getByRole('button', { name: 'Save my goal' }));
    await expect(man.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();
    await man.locator('details.share summary').first().click(); // opens the share form (a <details>, works without JS)
    await man.locator('input[name="consented"]').check();
    await man.getByRole('button', { name: 'Share this goal' }).click();
    await expect(man.getByRole('status')).toHaveText(/Shared with your grootman/); // the status line, not the goal's note

    // the grootman sees his man and co-signs
    const groot = await grootCtx.newPage();
    await groot.goto(origin + '/grootman');
    await expect(groot.getByRole('heading', { name: 'Your men' })).toBeVisible();
    await groot.getByRole('link', { name: new RegExp(manHandle) }).click();
    await expect(groot.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();
    await expect(groot.getByText('When before work, I will walk to the taxi rank.')).toBeVisible();
    await groot.getByRole('link', { name: 'Walk every morning' }).click(); // answered on the goal's own page (F144)
    await groot.getByRole('button', { name: 'Co-sign', exact: true }).click();
    await expect(groot.getByText('Co-signed. He will see it.')).toBeVisible();

    // the man reloads and sees the co-sign, then stops sharing
    await man.reload();
    await expect(man.getByText(/He co-signed it/)).toBeVisible();
    await man.getByRole('button', { name: 'Stop sharing' }).click();
    await expect(man.getByText(/Stopped sharing/)).toBeVisible();
    // the grootman no longer sees the goal
    expect((await groot.reload())?.status()).toBe(404);
    await groot.goto(origin + '/grootman/requests');
    await expect(groot.locator('main[data-screen-code="GM-19"]')).toHaveAttribute('data-state', 'ok');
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
  await pressInView(page.getByRole('button', { name: 'Save my goal' }));
  await page.locator('details.share summary').first().click();
  await page.locator('input[name="consented"]').check();
  await page.getByRole('button', { name: 'Share this goal' }).click();
  await expect(page.getByText(/don't have a grootman set up yet/)).toBeVisible();
});

test('F156: he shared a goal with a grootman he no longer has: nowhere is it called the new one\'s, and he can share it again', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const origin = baseURL!, op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
  try {
    const manCtx = await browser.newContext(), aCtx = await browser.newContext(), bCtx = await browser.newContext();
    const me = await idOf(op, await signUp(manCtx, origin)), first = await signUp(aCtx, origin), second = await signUp(bCtx, origin);
    const pair = async (h: string) => op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'e2e')`, [me, await idOf(op, h)]);
    await pair(first);
    const man = await manCtx.newPage();
    await man.goto(origin + '/goals');
    await man.getByRole('button', { name: 'Set a goal' }).click();
    await man.getByLabel('Body & fitness').check();
    await man.getByLabel('Your goal, in your own words').fill('Walk every morning');
    await man.getByLabel('When (a time or a place)').fill('before work');
    await man.getByLabel('I will (one tiny step)').fill('walk to the taxi rank');
    await pressInView(man.getByRole('button', { name: 'Save my goal' }));
    const share = async () => {
      await man.locator('details.share summary').first().click();
      await man.locator('input[name="consented"]').check();
      await man.getByRole('button', { name: 'Share this goal' }).click();
      await expect(man.getByRole('status')).toHaveText(/Shared with your grootman/);
    };
    await share();
    await expect(man.locator('.shared-note')).toContainText('Shared with your grootman.');
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE member_id = $1`, [me]);
    await pair(second);

    await man.goto(origin + '/goals');
    await expect(man.locator('.shared-note')).toContainText('You shared this with the grootman you had before.');
    await expect(man.locator('.shared-note')).not.toContainText('Shared with your grootman');
    const news = await (await manCtx.request.get(origin + '/api/cosign/news')).json();
    expect(news.grootman).toBe(second); expect(news.shares.map((s: { by: string | null }) => s.by)).toEqual([null]);
    await man.goto(origin + '/cosign');
    await expect(man.locator('li.mine')).toContainText("He can't see it now"); await expect(man.locator('li.mine')).not.toContainText(second);
    await man.goto(origin + '/goals');
    await man.locator('.more a').first().click();
    await expect(man.locator('main')).not.toContainText('Waiting for');

    await man.goto(origin + '/goals');
    await share(); // the man he has now
    await expect(man.locator('.shared-note')).toHaveText(/^\s*Shared with your grootman\./);
    expect((await op.query(`SELECT count(*)::int AS n FROM operational.goal_shares s JOIN operational.mentorship m ON m.id = s.mentorship_id WHERE s.member_id = $1 AND m.status = 'active'`, [me])).rows[0].n).toBe(1);
  } finally { await op.end(); }
});
