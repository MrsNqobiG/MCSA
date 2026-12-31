import { test, expect, type APIRequestContext } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import pg from 'pg';
import { exportEvidenceFile, signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert, submitForm } from './targets';
import { onlyOnTestDb } from '../helpers/test-db';

/**
 * S5 + S6 (Amendment 01 §4b, approved 10 Nov; L358/L357), as people meet them. An admin locks down from the security
 * console. During the lockdown: an expert may read HIS claimed ticket once (logged break-glass, DSD D6) and is refused
 * after that, while the help card, "I'm not safe" (a new help request) and claiming all still work — the §4b test. One admin's agreement does not
 * unlock; a second, different admin's does, and reading works again. The admin exports the evidence file and the
 * plain verifier says VERIFIED. A moderator is refused the console and its actions. Needs the database.
 * Synthetic accounts only. "Open care threads" are not built yet (worklist A2-P1-11): not tested, not claimed.
 */
// A lockdown left by another run (or by this one failing half-way) would refuse every expert test in the suite. It is
// ended here the only way the database allows: two (synthetic) admin votes, then the end time. Owner credential: the
// test database only (env.sh).
async function endLockdowns(): Promise<void> {
  if (!process.env.PG_URL_OWNER) return;
  onlyOnTestDb(true, 'lockdown.spec');
  const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await c.connect();
  try {
    await c.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'e2e cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL`);
    await c.query(`UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`);
  } finally {
    await c.end();
  }
}
test.describe.configure({ mode: 'serial' }); // the lockdown is app-wide: nothing else in this file may run beside it
test.beforeAll(endLockdowns);
test.afterAll(endLockdowns);

async function ownerQuery(sql: string, params: unknown[]): Promise<any[]> {
  const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await c.connect();
  try { return (await c.query(sql, params)).rows; } finally { await c.end(); }
}
const claimedBy = (ticketId: string) => ownerQuery(`SELECT claimed_by::text AS by FROM clinical.crisis_tickets WHERE id = $1`, [ticketId]).then((r) => (r[0]?.by ?? null) as string | null);
const form = (req: APIRequestContext, origin: string, path: string, data: Record<string, string>) => req.post(path, { headers: { origin, accept: 'text/html' }, form: data });

test('a moderator is refused the console, the lockdown and the evidence export', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    expect((await page.goto('/moderate?why=e2e%20lockdown'))?.status()).toBe(200);
    expect((await page.goto('/admin/security'))?.status()).toBe(403);
    expect((await form(page.request, baseURL!, '/admin/security?/lock', { reason: 'x' })).status()).toBe(403);
    expect((await form(page.request, baseURL!, '/admin/security?/unlock', { lockdownId: '00000000-0000-0000-0000-000000000000', reason: 'x' })).status()).toBe(403);
    expect((await form(page.request, baseURL!, '/admin/security/evidence', { from: '2026-11-01', to: '2026-11-02', reason: 'x' })).status()).toBe(403);
  } finally {
    await ctx.close();
  }
});

test('lockdown: reading stops for staff, the help path keeps working, two admins unlock; the evidence file verifies', async ({ browser, baseURL }) => {
  test.setTimeout(300_000);
  const exCtx = await browser.newContext({ serviceWorkers: 'block' });
  const a1Ctx = await browser.newContext();
  const a2Ctx = await browser.newContext({ acceptDownloads: true });
  const manCtx = await browser.newContext();
  let backlog: string[] = [];
  try {
    const ex = await exCtx.newPage();
    const handle = await signInAsSyntheticExpert(ex);
    test.skip(!handle || !process.env.PG_URL_OWNER, 'NO DATABASE / no staff sign-in — this test DID NOT RUN');
    const expertId = await ownerQuery(`SELECT id::text AS id FROM operational.accounts WHERE handle = $1`, [handle]).then((r) => r[0].id as string);
    // L373: a backlog of older Tier-1 tickets, more than one page of the queue, as CI had (559). The man's new ticket is then
    // NOT on the first page: the claim below must not depend on where it sits. Closed again in finally.
    backlog = (await ownerQuery(
      `INSERT INTO clinical.crisis_tickets (source, severity_tier, status, created_at)
         SELECT 'help', 1, 'fallback', now() - make_interval(mins => 120 + g) FROM generate_series(1, 60) g RETURNING id::text AS id`, [])).map((r) => r.id as string);
    // a man asks for help; the expert claims THAT ticket (by its id) before anything happens
    const asked = await manCtx.request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe' }, headers: { origin: baseURL! } });
    expect(asked.status()).toBe(200);
    const ticketId = (await asked.json()).ticketId as string;
    expect(ticketId).toMatch(/^[0-9a-f-]{36}$/);
    // L373: claimed BY ID through the server's claim action, not by finding it in the queue. The queue is oldest-first
    // and paged (correct triage), so on a busy database (CI had 559 older Tier-1 tickets) a new ticket is not on the
    // first page and a click on it waited forever. The claim is proven in the database and on his own "mine" list.
    expect((await form(ex.request, baseURL!, '/expert?/claim', { ticketId })).status()).toBe(200);
    expect(await claimedBy(ticketId), 'the expert holds THAT ticket').toBe(expertId);
    await ex.goto('/expert');
    await expect(ex.locator('li.ticket.mine', { has: ex.locator(`input[value="${ticketId}"]`) })).toHaveCount(1);

    // the first admin locks down from the console
    const a1 = await a1Ctx.newPage();
    test.skip(!(await signInAsSyntheticAdmin(a1)), 'NO DATABASE — this test DID NOT RUN');
    await a1.goto('/admin/security');
    await expect(a1.locator('main')).toContainText('Not locked down.');
    const endedBefore = await a1.locator('.timeline li').filter({ hasText: 'Lockdown ended: two admins agreed.' }).count(); // L734: other tests end lockdowns too
    await a1.locator('#lock-reason').fill('synthetic drill');
    await submitForm(a1, a1.getByRole('button', { name: 'Lock down now' }));
    await expect(a1.locator('.lockdown')).toContainText('Locked down since');

    // during the lockdown: the expert may read HIS claimed ticket once, as logged break-glass (DSD D6) ...
    const glass = await form(ex.request, baseURL!, '/expert?/view', { ticketId, why: 'first contact during lockdown (synthetic)' });
    expect(glass.status()).toBe(200);
    const glassBody = await glass.text();
    expect(glassBody).toContain('Ticket content');
    expect(glassBody).toContain('Logged as break-glass.');
    // said where the page lands, beside his words (drawn from the answer above: a second real read is refused)
    expect(glassBody.match(/id="queue-content"[^>]*>([\s\S]*?)<\/div>/)?.[1]).toContain('Logged as break-glass.');
    // ... and no more: a second read of it is refused
    const refused = await form(ex.request, baseURL!, '/expert?/view', { ticketId, why: 'again during lockdown (synthetic)' });
    expect(refused.status()).toBe(403);
    expect(await refused.text()).toContain('paused for every staff account: a security lockdown');
    // ... while the man's help path works: the help card with its numbers, "I'm not safe", and a claim
    const man = await manCtx.newPage();
    const help = await man.goto('/help');
    expect(help?.status()).toBe(200);
    await expect(man.locator('a[href^="tel:"]').first()).toBeVisible();
    const second = await manCtx.request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe' }, headers: { origin: baseURL! } });
    expect(second.status()).toBe(200);
    expect((await second.json()).ok, '"I\'m not safe" during a lockdown is accepted').toBe(true);
    // claiming still works during the lockdown: the new help request, claimed by its id (L373: not by queue position)
    const secondId = (await second.json()).ticketId as string;
    expect((await form(ex.request, baseURL!, '/expert?/claim', { ticketId: secondId })).status()).toBe(200);
    expect(await claimedBy(secondId), 'claiming works during a lockdown').toBe(expertId);

    // one admin's agreement is not enough
    await a1.locator('#unlock-reason').fill('reviewed (synthetic)');
    await submitForm(a1, a1.getByRole('button', { name: 'Agree to unlock' }));
    await expect(a1.getByRole('status')).toContainText('A second, different admin must agree too.');
    expect((await form(ex.request, baseURL!, '/expert?/view', { ticketId, why: 'still locked (synthetic)' })).status()).toBe(403);
    // a second admin agrees: unlocked, and reading works again
    const a2 = await a2Ctx.newPage();
    test.skip(!(await signInAsSyntheticAdmin(a2)), 'NO DATABASE — this test DID NOT RUN');
    await a2.goto('/admin/security');
    await a2.locator('#unlock-reason').fill('reviewed too (synthetic)');
    await submitForm(a2, a2.getByRole('button', { name: 'Agree to unlock' }));
    await expect(a2.getByRole('status')).toContainText('Unlocked: two admins agreed.');
    const again = await form(ex.request, baseURL!, '/expert?/view', { ticketId, why: 'after unlock (synthetic)' });
    expect(again.status()).toBe(200);
    expect(await again.text()).toContain('Ticket content');

    // the plain timeline names the lockdown and says the help path stayed safe
    await a2.goto('/admin/security');
    const lines = a2.locator('.timeline li');
    await expect(lines.filter({ hasText: 'Lockdown ended: two admins agreed.' }), `timeline: ${(await a2.locator('main').innerText()).slice(0, 1500)}`).toHaveCount(endedBefore + 1);
    await expect(lines.first()).toContainText('Still safe: The help card, the numbers and "I\'m not safe" do not depend on this and keep working.');

    // S6: the evidence file for today downloads and the plain verifier says VERIFIED
    const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    await a2.locator('#ev-to').fill(tomorrow);
    await a2.locator('#ev-reason').fill('synthetic police report drill');
    const file = await exportEvidenceFile(a2);
    expect(fs.statSync(file).size).toBeGreaterThan(0);
    expect(execFileSync(process.execPath, ['tools/verify-evidence.mjs', file], { encoding: 'utf8' })).toMatch(/^VERIFIED \d+ entries/);
  } finally {
    if (backlog.length) await ownerQuery(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [backlog]);
    await Promise.all([exCtx.close(), a1Ctx.close(), a2Ctx.close(), manCtx.close()]);
    await endLockdowns(); // never leave the app locked down for the next spec, even when a step above failed
  }
});
