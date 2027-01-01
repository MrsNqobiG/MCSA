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

  it('gate 19, 8: his phone names the one no that came before this yes, though we got it later: that one does not count; any other no does, and nothing of it is stored', async () => {
    const a = await member(true), askedAt = new Date(Date.now() - 5000), first = crypto.randomUUID(), ref = crypto.randomUUID();
    await id.recordConsent(a, 'crisis_features', false, { clientRef: first }); // dated when it came: after his yes
    const ask = (overNo?: string) => cc.ticketIdentity({ accountId: a, consented: true, askedNow: true, ref, askedAt, overNo });
    expect(await ask()).toEqual({ ok: false, reason: 'consent_required' }); expect(await ask(crypto.randomUUID()), 'another reference').toEqual({ ok: false, reason: 'consent_required' });
    expect(await ask(first)).toEqual({ ok: true, raisedBy: a }); expect(await onceRecords(a)).toHaveLength(1);
    await id.recordConsent(a, 'crisis_features', false, { clientRef: crypto.randomUUID() }); expect(await ask(first), 'a second no after it').toEqual({ ok: false, reason: 'consent_required' });
    const b = await member(true); await id.recordConsent(b, 'crisis_features', false); expect(await cc.ticketIdentity({ accountId: b, consented: true, askedNow: true, ref: crypto.randomUUID(), askedAt, overNo: first }), 'one with no reference still counts').toEqual({ ok: false, reason: 'consent_required' });
    expect(JSON.stringify((await op.query('SELECT * FROM operational.consent_records WHERE account_id = $1 AND purpose = $2', [a, 'crisis_request_once'])).rows)).not.toContain(first);
  });

  it('his no is still on his phone, behind the request: refused as his though his switch reads on here, and nothing is recorded; nobody signed in is still "signed out"', async () => {
    const a = await member(true), ref = crypto.randomUUID();
    for (const askedNow of [false, true]) expect(await cc.ticketIdentity({ accountId: a, consented: true, askedNow, saidNo: true, ref })).toEqual({ ok: false, reason: 'consent_required' });
    expect(await onceRecords(a)).toEqual([]); expect(await cc.ticketIdentity({ accountId: null, consented: true, askedNow: false, saidNo: true })).toEqual({ ok: false, reason: 'signed_out' });
    expect(await cc.ticketIdentity({ accountId: a, consented: false, askedNow: false, saidNo: true }), 'a request that never claimed his yes is not refused').toEqual({ ok: true, raisedBy: a });
  });

  it('his "no" is still on his phone when his newer Yes arrives: both are on his record, in that order, and the request is his with that Yes behind it', async () => {
    const a = await member(true), ref = crypto.randomUUID(), owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), ago = (s: number) => new Date(Date.now() - s * 1000);
    await owner.connect(); await owner.query(`UPDATE operational.consent_records SET captured_at = now() - interval '1 day' WHERE account_id = $1`, [a]); await owner.end();
    for (let i = 0; i < 2; i++) expect(await cc.ticketIdentity({ accountId: a, consented: true, askedNow: true, ref, askedAt: ago(300) })).toEqual({ ok: true, raisedBy: a });
    await id.recordConsent(a, 'crisis_features', false, { queuedSeconds: 600, clientRef: crypto.randomUUID() });
    // his "no" comes after the Yes here, and was said before it: the order is in the times, not in the rows
    const reader = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await reader.connect(); const { rows } = await reader.query(`SELECT purpose, granted, extract(epoch FROM now() - captured_at)::int ago FROM operational.consent_records WHERE account_id = $1 AND captured_at > now() - interval '1 hour' ORDER BY captured_at`, [a]); await reader.end();
    expect(rows.map((r) => [r.purpose, r.granted])).toEqual([['crisis_features', false], ['crisis_request_once', true]]); expect(rows[0].ago).toBeGreaterThanOrEqual(595); expect(rows[1].ago).toBeLessThan(330);
    expect(await onceRecords(a)).toHaveLength(1); const { consentHistory } = await (await import('../../src/lib/server/rights')).exportData(a) as unknown as { consentHistory: { purpose: string; granted: boolean; said_at: string }[] }; expect(consentHistory.filter((r) => r.purpose === 'crisis_request_once')).toHaveLength(1);
    expect(consentHistory.filter((r) => r.purpose === 'crisis_request_once' || (r.purpose === 'crisis_features' && !r.granted)).sort((x, y) => +new Date(x.said_at) - +new Date(y.said_at)).map((r) => r.purpose), 'and in his file').toEqual(['crisis_features', 'crisis_request_once']);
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
  it('the Yes is stamped when he said it, not when a kept copy arrived', async () => {
    const a = await member(false);
    const askedAt = new Date(Date.now() - 2 * 3600 * 1000), owner = new (await import('pg')).default.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect(); await owner.query(`UPDATE operational.consent_records SET captured_at = now() - interval '1 day' WHERE account_id = $1`, [a]); await owner.end(); // he joined yesterday, with the switch off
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
