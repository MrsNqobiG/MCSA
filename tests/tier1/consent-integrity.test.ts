import { onceRef } from '../../src/lib/server/security/ref';
import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * SG2 (operator, 22 Dec: safety gaps first) — s11: the burden of proof is ours, so a consent record must be evidence.
 *   - the app's own database login can add one and never change or delete it, or its words; account deletion still works;
 *   - an answer that waited on the phone keeps the time he gave it, and one answer is one record however often it arrives;
 *   - a late "yes" never undoes a "no" he gave after it; a "no" always takes effect;
 *   - the record says which words his phone showed, or says plainly that we could not tell.
 * Written BEFORE the change. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 consent-integrity SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('consent records are evidence (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let words: typeof import('../../src/lib/server/consent-wording');
  let op: pg.Pool, owner: pg.Pool;
  const join = async () => {
    const res = await id.signUp({ handle: 'CI_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId;
  };
  const rows = async (a: string, purpose = 'research') =>
    (await op.query(`SELECT granted, wording_version, at, captured_at, source, derived_from FROM operational.consent_records WHERE account_id = $1 AND purpose = $2 ORDER BY id`, [a, purpose])).rows;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    words = await import('../../src/lib/server/consent-wording');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { await op.end(); await owner.end(); };
  });

  it('the app login cannot change, delete or empty a consent record or its words', async () => {
    const a = await join();
    for (const sql of [
      `UPDATE operational.consent_records SET granted = NOT granted WHERE account_id = '${a}'`,
      `DELETE FROM operational.consent_records WHERE account_id = '${a}'`,
      `UPDATE operational.consent_wordings SET wording = 'other words'`,
      `DELETE FROM operational.consent_wordings`,
      `TRUNCATE operational.consent_records CASCADE`,
      `TRUNCATE operational.consent_wordings CASCADE`
    ]) await expect(op.query(sql), sql).rejects.toMatchObject({ code: '42501' }); // permission denied
  });

  it('deleting an account still removes his consent records', async () => {
    const a = await join();
    expect((await rows(a)).length).toBeGreaterThan(0);
    await op.query(`DELETE FROM operational.accounts WHERE id = $1`, [a]);
    expect(await rows(a)).toEqual([]);
  });

  it('an answer that waited on the phone keeps the time he gave it, beside the time it arrived', async () => {
    const a = await join();
    // the "off" from signing up was three hours ago; his "on", tapped two hours ago, only arrives now
    await owner.query(`UPDATE operational.consent_records SET captured_at = now() - interval '3 hours' WHERE account_id = $1`, [a]);
    await id.recordConsent(a, 'research', true, { queuedSeconds: 7200, clientRef: randomUUID() });
    expect((await id.currentConsents(a)).research).toBe(true);
    const r = (await rows(a)).at(-1)!;
    expect(r.at.getTime() - r.captured_at.getTime()).toBeGreaterThan(7190_000);
    expect(r.at.getTime() - r.captured_at.getTime()).toBeLessThan(7210_000);
    expect(r.source).toBe('offline_queue');
  });

  it('one answer is one record, even when two copies arrive together', async () => {
    const a = await join();
    const before = (await rows(a)).length;
    const clientRef = randomUUID();
    await Promise.all([1, 2, 3].map(() => id.recordConsent(a, 'research', true, { clientRef })));
    await id.recordConsent(a, 'research', true, { clientRef, queuedSeconds: 60 });
    expect(await rows(a)).toHaveLength(before + 1);
    // another man's answer with the same reference is his own
    const b = await join();
    await id.recordConsent(b, 'research', true, { clientRef });
    expect((await id.currentConsents(b)).research).toBe(true);
  });

  it('a repeat of an old yes, arriving after his no, does not turn it back on', async () => {
    const a = await join();
    const clientRef = randomUUID();
    await id.recordConsent(a, 'research', true, { clientRef });
    await id.recordConsent(a, 'research', false, { clientRef: randomUUID() });
    await id.recordConsent(a, 'research', true, { clientRef, queuedSeconds: 30 });
    expect((await id.currentConsents(a)).research).toBe(false);
  });

  it('a late yes, tapped before a no from another phone, does not undo the no', async () => {
    const a = await join();
    await id.recordConsent(a, 'research', false);
    await id.recordConsent(a, 'research', true, { queuedSeconds: 3600, clientRef: randomUUID() });
    expect((await id.currentConsents(a)).research).toBe(false);
    // a yes he gives now does
    await id.recordConsent(a, 'research', true, { clientRef: randomUUID() });
    expect((await id.currentConsents(a)).research).toBe(true);
  });

  it('a one-time yes for a request, tapped before a no to Crisis features, does not undo that no: he is asked again, and nothing is written', async () => {
    const { ticketIdentity } = await import('../../src/lib/server/crisis-consent'), a = await join(), at = (s: number) => new Date(Date.now() - s * 1000), ask = (ref: string, askedAt: Date | null, ageUnknown = false) => ticketIdentity({ accountId: a, consented: true, askedNow: true, ref, askedAt, ageUnknown });
    await id.recordConsent(a, 'crisis_features', true); await id.recordConsent(a, 'crisis_features', false, { queuedSeconds: 60, clientRef: randomUUID() });
    const late = randomUUID(); expect(await ask(late, at(3600))).toEqual({ ok: false, reason: 'consent_required' });
    expect((await owner.query("SELECT 1 FROM operational.consent_records WHERE account_id = $1 AND derived_from = $2", [a, onceRef(a, late)])).rowCount).toBe(0);
    for (const [when, unknown] of [[at(5), false], [null, false], [null, true]] as const) expect(await ask(randomUUID(), when, unknown), 'after his no, now, or nobody can say when').toEqual({ ok: true, raisedBy: a });
  });

  it('asked again after a no, each yes to the same request is written down once, however often it is sent', async () => {
    const { ticketIdentity } = await import('../../src/lib/server/crisis-consent'), a = await join(), ref = randomUUID(), at = (s: number) => new Date(Date.now() - s * 1000), ask = (askedAt: Date | null, ageUnknown = false) => ticketIdentity({ accountId: a, consented: true, askedNow: true, ref, askedAt, ageUnknown });
    const no = (s: number) => id.recordConsent(a, 'crisis_features', false, { queuedSeconds: s, clientRef: randomUUID() }), said = async () => (await owner.query("SELECT derived_from d, captured_at t FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_request_once' ORDER BY id", [a])).rows;
    const [one, two, three] = [at(3000), at(1500), at(5)];
    await no(4000); expect(await ask(one)).toMatchObject({ ok: true }); await ask(one); expect(await said()).toHaveLength(1);
    await no(2000); expect(await ask(one)).toEqual({ ok: false, reason: 'consent_required' });
    await Promise.all([ask(two), ask(two)]); await ask(two); expect(await said()).toHaveLength(2);
    await no(1000); await ask(three); await ask(three); await ask(null, true); const all = await said();
    expect(all.map((r) => r.t.getTime())).toEqual([one, two, three].map((d) => d.getTime())); expect(all[0].d).toBe(onceRef(a, ref)); for (const r of all.slice(1)) expect(r.d).toMatch(new RegExp(`^${onceRef(a, ref)}#\\d+$`)); expect(new Set(all.map((r) => r.d)).size).toBe(3);
  });
  it('a yes whose time nobody knows, sent again after a later no, is written down again: it is relied on again', async () => {
    const { ticketIdentity } = await import('../../src/lib/server/crisis-consent'), a = await join(), ref = randomUUID(), ask = () => ticketIdentity({ accountId: a, consented: true, askedNow: true, ref, askedAt: null, ageUnknown: true }), rows = async () => (await owner.query("SELECT derived_from d, source s FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_request_once' ORDER BY id", [a])).rows;
    const no = () => id.recordConsent(a, 'crisis_features', false, { clientRef: randomUUID() }); await no(); await ask(); await ask(); expect(await rows()).toHaveLength(1);
    await no(); await ask(); await ask();
    const all = await rows(); expect(all.map((r) => r.d)).toEqual([onceRef(a, ref), expect.stringMatching(new RegExp(`^${onceRef(a, ref)}#\\d+$`))]); expect(all[1].s).toContain('time not known');
  });

  it('a no always takes effect, however late or odd its time', async () => {
    const a = await join();
    for (const queuedSeconds of [3600, 10 ** 12]) {
      await id.recordConsent(a, 'research', true);
      await id.recordConsent(a, 'research', false, { queuedSeconds, clientRef: randomUUID() });
      expect((await id.currentConsents(a)).research).toBe(false);
    }
  });

  it('keeps the words his phone showed when we know them, and says so when we do not', async () => {
    const a = await join();
    const old = randomBytes(8).toString('hex');
    await owner.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, 'research', 'older words (test)')`, [old]);
    await id.recordConsent(a, 'research', true, { wordingVersion: old });
    expect((await rows(a)).at(-1)!.wording_version).toBe(old);
    // known words of ANOTHER purpose, or words we never published: our own words of today, marked as not confirmed
    const other = words.wordings().get('messages')!.version;
    for (const v of [other, 'ffffffffffffffff']) {
      await id.recordConsent(a, 'research', true, { wordingVersion: v });
      const r = (await rows(a)).at(-1)!;
      expect(r.wording_version).toBe(words.wordings().get('research')!.version);
      expect(r.derived_from).toContain('words on his phone not known');
    }
  });

  it('the phone works out the same version as the server from the words on its screen', async () => {
    const { wordingVersion } = await import('../../src/lib/consent-version.js' as string);
    const { Component } = await import('../../src/lib/mockup/logic.js' as string);
    const v = new Component({ startScreen: 'privacy' }).renderVals();
    const ws = words.wordings();
    for (const [i, p] of words.SWITCH_PURPOSES.entries()) expect(await wordingVersion(p, `${v.consents[i].title} — ${v.consents[i].sub}`)).toBe(ws.get(p)!.version);
    expect(await wordingVersion('special_info_feelings', v.popiaChecks[2].label)).toBe(ws.get('special_info_feelings')!.version);
  });
});
