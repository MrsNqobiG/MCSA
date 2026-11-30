import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import crypto, { randomBytes } from 'node:crypto';

/**
 * L133 (worklist N2; operator 24 Oct: "'I'm not safe' without crisis-features consent: ask in the moment ('Send this
 * to an on-call counsellor?' Yes/No). The verified numbers are always shown. Clinician and lawyer to confirm.").
 * Written first, against a real database. Whose ticket is it?
 *   - standing Crisis-features consent → his (as before);
 *   - no standing consent, and he says Yes in the moment → his, AFTER a single-use consent ('crisis_request_once') is
 *     recorded with the exact words he saw; his standing switch is never changed;
 *   - no consent and no Yes → the old rule: his request is refused as his (the numbers are already on his screen);
 *   - signed out → never asked, never his.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 crisis-ask-now SKIPPED: database not configured.');
const handle = () => 'AN_' + randomBytes(5).toString('hex');

describe.skipIf(!HAVE_DB)('"I\'m not safe" asked in the moment (N2, Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let cc: typeof import('../../src/lib/server/crisis-consent');
  let op: pg.Pool;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    cc = await import('../../src/lib/server/crisis-consent');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });
  const member = async (crisis: boolean) => {
    const r = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    return r.accountId;
  };
  const onceRecords = async (accountId: string) => (await op.query(
    `SELECT r.granted, w.wording FROM operational.consent_records r JOIN operational.consent_wordings w ON w.version = r.wording_version
      WHERE r.account_id = $1 AND r.purpose = 'crisis_request_once'`, [accountId])).rows as { granted: boolean; wording: string }[];

  it('standing Crisis-features consent: his ticket, nothing new recorded', async () => {
    const a = await member(true);
    expect(await cc.ticketIdentity({ accountId: a, consented: true, askedNow: false })).toEqual({ ok: true, raisedBy: a });
    expect(await onceRecords(a)).toEqual([]);
  });

  it('no standing consent and a Yes in the moment: a single-use consent with the exact words, then his ticket; the switch stays off', async () => {
    const a = await member(false);
    expect(await cc.ticketIdentity({ accountId: a, consented: true, askedNow: true, ref: crypto.randomUUID() })).toEqual({ ok: true, raisedBy: a });
    const recs = await onceRecords(a);
    expect(recs).toHaveLength(1);
    expect(recs[0].granted).toBe(true);
    expect(recs[0].wording).toBe(cc.askNowWording());
    expect(recs[0].wording.length).toBeGreaterThan(10);
    expect(await id.hasConsent(a, 'crisis_features')).toBe(false);
  });

  it('no standing consent and no Yes: refused as his (consent_required); nothing recorded', async () => {
    const a = await member(false);
    expect(await cc.ticketIdentity({ accountId: a, consented: true, askedNow: false })).toEqual({ ok: false, reason: 'consent_required' });
    expect(await onceRecords(a)).toEqual([]);
  });

  it('signed out: never his, whatever the phone sends', async () => {
    expect(await cc.ticketIdentity({ accountId: null, consented: true, askedNow: true, ref: crypto.randomUUID() })).toEqual({ ok: false, reason: 'signed_out' });
    expect(await cc.ticketIdentity({ accountId: null, consented: false, askedNow: false })).toEqual({ ok: true, raisedBy: null });
  });

  // L133 review fixes
  it('one record per request: retries of the same request (same clientRef) never add a second Yes', async () => {
    const a = await member(false);
    const ref = crypto.randomUUID();
    for (let i = 0; i < 3; i++) expect(await cc.ticketIdentity({ accountId: a, consented: true, askedNow: true, ref })).toEqual({ ok: true, raisedBy: a });
    expect(await onceRecords(a)).toHaveLength(1);
    // a second, separate request is its own Yes
    await cc.ticketIdentity({ accountId: a, consented: true, askedNow: true, ref: crypto.randomUUID() });
    expect(await onceRecords(a)).toHaveLength(2);
  });
  it('a Yes with no request ref records nothing and is not his — an anonymous ticket, never a refusal', async () => {
    const a = await member(false);
    for (let i = 0; i < 3; i++) expect(await cc.ticketIdentity({ accountId: a, consented: true, askedNow: true })).toEqual({ ok: true, raisedBy: null });
    expect(await onceRecords(a)).toHaveLength(0);
  });
  it('the in-app attempt and the queue flush racing with the same request write ONE Yes', async () => {
    const a = await member(false);
    const ref = crypto.randomUUID();
    const r = await Promise.all(Array.from({ length: 6 }, () => cc.ticketIdentity({ accountId: a, consented: true, askedNow: true, ref })));
    for (const x of r) expect(x).toEqual({ ok: true, raisedBy: a });
    expect(await onceRecords(a)).toHaveLength(1);
  });
  it('L324 gate: through the route, the Yes is stamped from answeredSeconds, NEVER from attemptedSeconds (his first tap)', async () => {
    const tickets = await import('../../src/routes/api/crisis/tickets/+server');
    const a = await member(false);
    const post = (body: Record<string, unknown>) => (tickets.POST as unknown as (e: unknown) => Promise<Response>)({
      request: new Request('https://localhost/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
      locals: { session: { accountId: a, handle: 'x', role: 'member', expertStatus: 'none', mfaEnrolled: false } }, getClientAddress: () => '127.0.0.1'
    });
    const stamp = async () => new Date((await op.query(`SELECT captured_at FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_request_once' ORDER BY captured_at DESC LIMIT 1`, [a])).rows[0].captured_at).getTime();
    // waited three hours since his first tap; said Yes 10 s ago
    const r1 = await post({ source: 'help', hint: 'not_safe', clientRef: crypto.randomUUID(), consented: true, askedNow: true, attemptedSeconds: 3 * 3600, answeredSeconds: 10 });
    expect(r1.status).toBe(200);
    expect(Math.abs(await stamp() - (Date.now() - 10_000))).toBeLessThan(3000);
    // a Yes that reaches the server more than a day after he gave it: recorded at its arrival (documented in
    // TECHNICAL_SUMMARY step 3: the phone's clock is trusted for at most a day)
    const r3 = await post({ source: 'help', hint: 'not_safe', clientRef: crypto.randomUUID(), consented: true, askedNow: true, attemptedSeconds: 31 * 3600, answeredSeconds: 30 * 3600 });
    expect(r3.status).toBe(200);
    expect(Date.now() - await stamp()).toBeLessThan(3000);
    // an old phone that sends no answer time: stamped now, never at the first tap
    const r2 = await post({ source: 'help', hint: 'not_safe', clientRef: crypto.randomUUID(), consented: true, askedNow: true, attemptedSeconds: 3 * 3600 });
    expect(r2.status).toBe(200);
    expect(Date.now() - await stamp()).toBeLessThan(3000);
  });

  it('the Yes is stamped when he said it, not when a kept copy arrived', async () => {
    const a = await member(false);
    const askedAt = new Date(Date.now() - 2 * 3600 * 1000);
    await cc.ticketIdentity({ accountId: a, consented: true, askedNow: true, ref: crypto.randomUUID(), askedAt });
    const row = (await op.query(`SELECT captured_at FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_request_once'`, [a])).rows[0];
    expect(Math.abs(new Date(row.captured_at).getTime() - askedAt.getTime())).toBeLessThan(2000);
  });
  it('a once-only Yes is never part of his current consents, and the export says what it is', async () => {
    const a = await member(false);
    await cc.ticketIdentity({ accountId: a, consented: true, askedNow: true, ref: crypto.randomUUID() });
    expect(Object.keys(await id.currentConsents(a))).not.toContain('crisis_request_once');
    const rights = await import('../../src/lib/server/rights');
    const ex = await rights.exportData(a) as unknown as { consentHistory?: { purpose: string; note: string | null }[] };
    const rows = (ex.consentHistory ?? []).filter((r) => r.purpose === 'crisis_request_once');
    expect(rows).toHaveLength(1);
    expect(rows[0].note).toMatch(/one help request; not a setting/);
  });

  it('the single-use consent is not a switch: the consent API cannot set it', async () => {
    const consentRoute = await import('node:fs').then((fs) => fs.readFileSync('src/routes/api/consent/+server.ts', 'utf8'));
    expect(consentRoute).not.toMatch(/crisis_request_once/);
  });
});
