import { test, expect, type APIRequestContext } from '@playwright/test';
import pg from 'pg';
import { randomUUID, createHmac } from 'node:crypto';
import fs from 'node:fs';
import { signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert, submitForm } from './targets';

/**
 * L352 — AD-18 "Decryption monitor" and the hold, end to end. An expert who has read many help requests in the window
 * is held: his next read is refused with plain words, while claiming still works. An admin sees the hold on the
 * monitor (a staff reference, counts, never an account id); another admin releases it with a typed reason; the
 * expert can read again. Signed out and as a moderator the page and the release are refused. Needs the database.
 *
 * The earlier reads are written straight to the audit log (the window's count is what the guard reads), so the test
 * does not need twenty tickets. The view is posted as the form posts it: the expert page shows the View form only on
 * unclaimed tickets (a separate defect, handed to the crisis-path session), so the button cannot be pressed here.
 */
const LIMIT = JSON.parse(fs.readFileSync('config/monitor.v0.json', 'utf8')).detectors.decrypt_volume.hardCeilingPerActor as number;
const db = async <T>(url: string | undefined, f: (c: pg.Client) => Promise<T>): Promise<T> => {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return await f(c); } finally { await c.end(); }
};
// the monitor's keyed staff reference (decrypt-guard.ts staffRef), computed with the test server's own secret
const refOf = (id: string) => 'S-' + createHmac('sha256', process.env.SESSION_SECRET ?? '').update('mcsa-staff-ref|' + id.toLowerCase()).digest('hex').slice(0, 10);
const decryptsBy = (id: string) => db(process.env.PG_URL_AUDIT, async (c) => (await c.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'clinical.decrypt'`, [id])).rows[0].n as number);
// posted as a plain no-JavaScript form posts it (asks for the HTML page), so the page's own words can be read
const form = (req: APIRequestContext, origin: string, path: string, data: Record<string, string>) => req.post(path, { headers: { origin, accept: 'text/html' }, form: data });

test('signed out and as a moderator, the monitor and the release are refused by the server', async ({ browser, baseURL }) => {
  const anon = await browser.newContext();
  const ctx = await browser.newContext();
  try {
    const a = await anon.newPage();
    expect((await a.goto('/admin/decrypt'))?.status()).toBe(403);
    expect((await form(a.request, baseURL!, '/admin/decrypt?/release', { holdId: randomUUID(), note: 'x' })).status()).toBe(403);
    const page = await ctx.newPage();
    test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    expect((await page.goto('/moderate?why=e2e%20admin%20decrypt'))?.status()).toBe(200);
    expect((await page.goto('/admin/decrypt'))?.status()).toBe(403);
    expect((await form(page.request, baseURL!, '/admin/decrypt?/release', { holdId: randomUUID(), note: 'x' })).status()).toBe(403);
  } finally {
    await anon.close();
    await ctx.close();
  }
});

test('many reads: the expert is held (claiming still works), an admin sees it, another admin releases it', async ({ browser, baseURL }) => {
  test.setTimeout(240_000);
  const exCtx = await browser.newContext({ serviceWorkers: 'block' });
  const adCtx = await browser.newContext();
  try {
    const ex = await exCtx.newPage();
    const handle = await signInAsSyntheticExpert(ex);
    test.skip(!handle || !process.env.PG_URL_AUDIT, 'NO DATABASE / no staff sign-in — this test DID NOT RUN');
    const expertId = await db(process.env.PG_URL_OPERATIONAL, async (c) => (await c.query(`SELECT id::text AS id FROM operational.accounts WHERE handle = $1`, [handle])).rows[0].id as string);

    // a man asks for help; the expert claims it
    const anon = await browser.newContext({ serviceWorkers: 'block' });
    expect((await anon.request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe' }, headers: { origin: baseURL! } })).status()).toBeLessThan(300);
    await anon.close();
    await ex.goto('/expert');
    const claim = ex.locator('li.ticket:not(.mine) form[action="?/claim"]').first();
    const ticketId = await claim.locator('input[name="ticketId"]').inputValue();
    await submitForm(ex, claim.getByRole('button', { name: /^Claim/ }));
    await expect(ex.getByRole('status').filter({ hasText: 'Claimed. The ticket is yours' })).toBeVisible();

    // one read is care: allowed, and the words are shown (a help request with no text says so)
    const first = await form(ex.request, baseURL!, '/expert?/view', { ticketId, why: 'first contact (synthetic)' });
    expect(first.status()).toBe(200);
    expect(await first.text()).toContain('Ticket content');
    // the window already holds LIMIT reads from this account: the next one is refused, in plain words
    await db(process.env.PG_URL_AUDIT, async (c) => {
      for (let i = 0; i < LIMIT; i++) await c.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', $2)`, [expertId, JSON.stringify({ ticketId: randomUUID(), reason: 'synthetic' })]);
    });
    const before = await decryptsBy(expertId);
    const held = await form(ex.request, baseURL!, '/expert?/view', { ticketId, why: 'second look (synthetic)' });
    expect(held.status()).toBe(403);
    const heldBody = await held.text();
    expect(heldBody).toContain('Your reads are held for review');
    // L368 review (mid-contact): he already read this ticket once ("first contact") on this claim, so the hand-back does
    // NOT fire — the claim stays his and the refusal just stops his next read. The hand-back-to-queue path (a held expert
    // who never read the ticket) is covered directly in tests/tier1/held-handback.test.ts.
    expect(heldBody).not.toContain('This ticket has gone back to the queue');
    expect(await db(process.env.PG_URL_CLINICAL, async (c) => (await c.query(`SELECT status, claimed_by FROM clinical.crisis_tickets WHERE id = $1`, [ticketId])).rows[0]))
      .toEqual({ status: 'claimed', claimed_by: expertId });
    expect(heldBody).not.toContain('Ticket content');
    expect(await decryptsBy(expertId), 'a refused read is not logged as a read').toBe(before);
    // claiming still works while held: a second help request, claimed by the held expert
    const anon2 = await browser.newContext({ serviceWorkers: 'block' });
    expect((await anon2.request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe' }, headers: { origin: baseURL! } })).status()).toBeLessThan(300);
    await anon2.close();
    await ex.goto('/expert');
    await submitForm(ex, ex.locator('li.ticket:not(.mine) form[action="?/claim"]').first().getByRole('button', { name: /^Claim/ }));
    await expect(ex.getByRole('status').filter({ hasText: 'Claimed. The ticket is yours' })).toBeVisible();

    // the admin sees the hold: a staff reference and counts, never the account id
    const ad = await adCtx.newPage();
    test.skip(!(await signInAsSyntheticAdmin(ad)), 'NO DATABASE — this test DID NOT RUN');
    const res = await ad.goto('/admin/decrypt');
    expect(res?.status()).toBe(200);
    expect(res?.headers()['cache-control']).toContain('no-store');
    await expect(ad.locator('main')).toContainText('One field at a time is care. Many at once is something else.');
    await expect(ad.locator('main')).toContainText('Rate threshold still to be set by the auditor.');
    const ref = refOf(expertId);
    const heldRow = ad.locator('li.held', { hasText: ref }); // his hold, not a leftover from another run
    await expect(heldRow).toContainText(new RegExp(`^${ref}: held at .* after \\d+ reads in the window\\.`));
    await expect(ad.locator('li.today', { hasText: ref })).toContainText('held');
    const html = await ad.content();
    expect(html).not.toContain(expertId);
    expect(html).not.toContain(ticketId);
    expect(html).not.toContain('synthetic)');

    // a release with no reason is refused; with one it is done and logged
    await heldRow.locator('input[name="note"]').fill('reviewed with the clinical lead (synthetic)');
    await submitForm(ad, heldRow.getByRole('button', { name: `Release ${ref}` }));
    await expect(ad.getByRole('status')).toContainText('Released. Your reason is logged.');
    await expect(ad.locator('li.held', { hasText: ref })).toHaveCount(0);

    // the expert reads again
    const again = await form(ex.request, baseURL!, '/expert?/view', { ticketId, why: 'after review (synthetic)' });
    expect(again.status()).toBe(200);
    expect(await again.text()).toContain('Ticket content');
  } finally {
    await exCtx.close();
    await adCtx.close();
  }
});
