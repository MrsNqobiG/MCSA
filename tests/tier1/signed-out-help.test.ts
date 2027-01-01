import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * F43 (operator, 23 Dec, "Yes, send it"): a man whose session has ended presses "I'm not safe". Until now the server said
 * 401 and no person was told. It now goes at once: top tier, no name, never refused, one request however often it is sent;
 * nothing is recorded as his consent and nothing links it to his account. Real database, the real route.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 signed-out-help SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('"I\'m not safe" when nobody is signed in (F43, Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let POST: (e: never) => Promise<Response>;
  let cl: pg.Pool, op: pg.Pool, owner: pg.Pool;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    POST = (await import('../../src/routes/api/crisis/tickets/+server')).POST as never;
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { await cl.end(); await op.end(); await owner.end(); };
  });
  const man = async (crisis = true) => {
    const handle = 'so_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    return { handle, accountId: r.accountId };
  };
  const press = async (session: { handle: string; accountId: string } | null, extra: Record<string, unknown> = {}, locals: Record<string, unknown> = {}) => {
    const clientRef = (extra.clientRef as string) ?? randomUUID();
    const res = await POST({
      request: new Request('http://x/api/crisis/tickets', { method: 'POST', body: JSON.stringify({ source: 'help', hint: 'not_safe', consented: true, ...extra, clientRef }) }),
      locals: { session, ...locals }, getClientAddress: () => '127.0.0.1'
    } as never);
    const rows = (await cl.query(`SELECT id, raised_by, severity_tier, status FROM clinical.crisis_tickets WHERE client_ref = $1`, [clientRef])).rows;
    return { status: res.status, body: await res.json(), rows, clientRef };
  };
  const onceRecords = async (a: string) => (await op.query(`SELECT count(*)::int n FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_request_once'`, [a])).rows[0].n;
  const auditOf = async (ticketId: string) => (await owner.query(`SELECT actor FROM audit.log WHERE meta->>'ticketId' = $1`, [ticketId])).rows.map((r) => r.actor);

  it('goes at once, top tier, without a name; the answer has no request id', async () => {
    const a = await man();
    for (const askedNow of [false, true]) {
      const r = await press(null, { pageHandle: a.handle, askedNow });
      expect(r.status).toBe(200);
      expect(r.rows).toHaveLength(1);
      expect(r.rows[0]).toMatchObject({ raised_by: null, severity_tier: 1, status: 'broadcast' });
      expect(r.body).toEqual({ ok: true, tier: 1, named: false, line: 'sentNoReply', helpUrl: '/help' });
      expect(new Set(await auditOf(r.rows[0].id))).toEqual(new Set(['anonymous', 'system']));
    }
    expect(await onceRecords(a.accountId)).toBe(0);
  });

  it('the database takes every kind of event that the code writes', async () => {
    const { readdirSync, readFileSync } = await import('node:fs'), code = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(ts|js)$/.test(f)).map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n'), kinds = new Set([...code.matchAll(/INSERT INTO clinical\.ticket_events \(ticket_id, kind[^)]*\)\s*(?:VALUES \(|SELECT [\w.]+,)\s*\$?\d*,?\s*'(\w+)'|VALUES \(1, '(\w+)'[^)]*\)?\), \(2, '(\w+)'/g)].flatMap((m) => m.slice(1).filter(Boolean)));
    expect([...kinds].sort()).toEqual(expect.arrayContaining(['created', 'broadcast', 'claimed', 'lease_lapsed', 'timeout', 'fallback', 'thread_closed', 'pressed_again', 'decrypted', 'progress', 'thread_reopened'])); const t = (await press(null)).rows[0].id; for (const k of kinds) await cl.query('INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, $2)', [t, k]);
  });
  it.each([true, false])('his Yes is written down, the request can not be stored, and his sign-in ends before the next try: it goes without a name, and nothing in the two stores ties it to his account (switch on: %s)', async (on) => {
    const a = await man(on), clientRef = randomUUID(), name = `no_store_${clientRef.slice(0, 8)}`;
    await owner.query(`ALTER TABLE clinical.crisis_tickets ADD CONSTRAINT ${name} CHECK (client_ref::text <> '${clientRef}')`);
    try { expect((await press(a, { clientRef, askedNow: true })).status).toBe(500); } finally { await owner.query(`ALTER TABLE clinical.crisis_tickets DROP CONSTRAINT ${name}`); }
    expect(await onceRecords(a.accountId)).toBe(1);
    const r = await press(null, { clientRef, askedNow: true, pageHandle: a.handle }); expect(r.rows).toEqual([expect.objectContaining({ raised_by: null, severity_tier: 1 })]);
    const his = (await op.query(`SELECT * FROM operational.consent_records WHERE account_id = $1`, [a.accountId])).rows; expect(JSON.stringify(his)).not.toContain(clientRef); expect(await auditOf(r.rows[0].id)).not.toContain(a.accountId);
  });
  it('a Yes that was written down under the request\'s own reference, before that was changed, is not written down twice', async () => {
    const a = await man(), ref = randomUUID(), at = new Date(Date.now() - 60_000); await id.recordOnceConsent(a.accountId, 'crisis_request_once', randomUUID(), at);
    await owner.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version, captured_at, derived_from, source) SELECT account_id, purpose, granted, wording_version, captured_at, $2, source FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_request_once'`, [a.accountId, ref]);
    expect(await id.recordOnceConsent(a.accountId, 'crisis_request_once', ref, at)).toBe(false); expect(await onceRecords(a.accountId)).toBe(2);
    await id.recordConsent(a.accountId, 'crisis_features', false, { queuedSeconds: 30, clientRef: randomUUID() }); expect(await id.recordOnceConsent(a.accountId, 'crisis_request_once', ref, new Date()), 'the no between it and a newer Yes is seen').toBe(true);
  });
  it('the team has it as his already, he switches Crisis features off, presses again and says Yes: that Yes is on his record, once; not where he says it isn\'t him, or nobody is signed in', async () => {
    const a = await man(), first = await press(a), again = (extra: object, who: typeof a | null = a) => press(who, { clientRef: first.clientRef, askedNow: true, pressedSeconds: 2, attemptedSeconds: 60, yesSeconds: 1, ...extra });
    await id.recordConsent(a.accountId, 'crisis_features', false); await again({ saidNo: true }); await again({}, null); expect(await onceRecords(a.accountId)).toBe(0);
    for (let i = 0; i < 2; i++) { const r = await again({}); expect([r.status, r.rows[0].raised_by]).toEqual([200, a.accountId]); } expect(await onceRecords(a.accountId)).toBe(1);
    const spy = vi.spyOn(id, 'recordOnceConsent').mockRejectedValue(new Error('x')); try { expect((await again({})).status).toBe(200); } finally { spy.mockRestore(); }
    const b = await man(), second = await press(b); await press(b, { clientRef: second.clientRef, askedNow: true, notHim: true }); expect(await onceRecords(b.accountId)).toBe(0);
  });
  it('he presses again and the team had the first press: one request, and on it when he pressed again; never who, and the audit log hears nothing', async () => {
    const a = await man(), of = async (id: string) => (await cl.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'pressed_again' ORDER BY id`, [id])).rows.map((r) => r.meta);
    for (const session of [null, a]) {
      const first = await press(session, { attemptedSeconds: 0 }), id = first.rows[0].id, logged = await auditOf(id), again = (extra: object) => press(session, { clientRef: first.clientRef, ...extra });
      await cl.query(`UPDATE clinical.ticket_events SET at = at - interval '1 hour' WHERE ticket_id = $1`, [id]);
      const r = await again({ attemptedSeconds: 3600, pressedSeconds: 0 }); expect([r.status, r.body.ok, r.rows.length], session ? 'his' : 'no name').toEqual([200, true, 1]); expect(await of(id)).toEqual([{ pressedSeconds: 0 }]);
      await again({ attemptedSeconds: 3605, pressedSeconds: 5 }); await again({ attemptedSeconds: 3600 }); expect(await of(id), 'that press sent again, and a try that is no press').toHaveLength(1);
      await again({ attemptedSeconds: 3600, pressedSeconds: 3590 }); expect(await of(id), 'ten seconds after the first press: says nothing new').toHaveLength(1);
      await again({ attemptedSeconds: 3600, pressedSeconds: 1200 }); await again({ pressedSeconds: -5 }); await again({ pressedSeconds: 'x' }); expect(await of(id), 'another press, and one of a time nobody knows, once').toEqual([{ pressedSeconds: 0 }, { pressedSeconds: 1200 }, { pressedSeconds: -1 }]);
      expect(await auditOf(id)).toEqual(logged); expect(JSON.stringify(await of(id))).not.toContain(a.accountId);
      for (let i = 29; i > 0; i--) await again({ pressedSeconds: 10_000 + i * 100 }); { const all = (await of(id)).map((m) => m.pressedSeconds); expect(all, 'the events of one request stay few').toHaveLength(20); expect(Math.max(...all), 'and the newest ones stay').toBe(11_700); expect(all).toEqual(expect.arrayContaining([0, 1200, -1])); }
    }
  });
  it('two copies at once: the one that comes second still says that he pressed again; and where that cannot be written he still reads that the team has it', async () => {
    const triage = await import('../../src/lib/server/triage'), ref = randomUUID(); await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: ref });
    await cl.query(`UPDATE clinical.ticket_events SET at = at - interval '1 hour' WHERE ticket_id = (SELECT id FROM clinical.crisis_tickets WHERE client_ref = $1)`, [ref]); const count = async () => (await cl.query(`SELECT count(*)::int n FROM clinical.ticket_events e JOIN clinical.crisis_tickets t ON t.id = e.ticket_id WHERE t.client_ref = $1 AND e.kind = 'pressed_again'`, [ref])).rows[0].n;
    const { getPool } = await import('../../src/lib/server/db'), pool = getPool('clinical'), real = pool.query.bind(pool); let blind = true;
    const spy = vi.spyOn(pool, 'query').mockImplementation(((sql: string, p?: unknown[]) => { if (blind && String(sql).startsWith('SELECT raised_by, severity_tier')) { blind = false; return Promise.resolve({ rows: [] }); } return real(sql, p); }) as never);
    try { expect((await press(null, { clientRef: ref, pressedSeconds: 0 })).body.ok).toBe(true); } finally { spy.mockRestore(); } expect(await count()).toBe(1);
    const down = vi.spyOn(pool, 'query').mockImplementation(((sql: string, p?: unknown[]) => (String(sql).includes("'pressed_again'") ? Promise.reject(new Error('down')) : real(sql, p))) as never);
    try { const r = await press(null, { clientRef: ref, pressedSeconds: 600 }); expect([r.status, r.body]).toEqual([200, { ok: true, tier: 1, named: false, line: 'sentNoReply', helpUrl: '/help' }]); } finally { down.mockRestore(); } expect(await count()).toBe(1);
  });
  it('a lost reply, then the same request again: one request', async () => {
    const first = await press(null);
    const again = await press(null, { clientRef: first.clientRef });
    expect([again.status, again.rows.length, again.body.named]).toEqual([200, 1, false]);
  });

  it('he signs in again and the kept copy goes: still the one request, still without his name, no consent written, no audit link', async () => {
    const a = await man(false);
    const first = await press(null, { askedNow: true });
    const kept = await press(a, { clientRef: first.clientRef, askedNow: true, queuedBy: a.handle });
    expect([kept.status, kept.rows.length, kept.rows[0].raised_by, kept.body.named]).toEqual([200, 1, null, false]);
    expect(kept.body.notice).toBe("Your request for help that was saved on this phone earlier has reached the on-call team, without your name. We can't tell how old it is.");
    expect(await onceRecords(a.accountId)).toBe(0);
    expect(await auditOf(first.rows[0].id)).not.toContain(a.accountId);
  });

  it('it had already reached us under his name and only the reply was lost: he is not told it went without a name', async () => {
    const a = await man(), b = await man();
    const first = await press(a, { pageHandle: a.handle });
    for (const session of [null, b]) {
      const again = await press(session, { clientRef: first.clientRef, pageHandle: a.handle });
      expect(again.body).toEqual({ ok: true, tier: 1, named: true, line: 'sentOnly', helpUrl: '/help' });
      expect(again.rows).toEqual([expect.objectContaining({ raised_by: a.accountId })]);
    }
  });

  // operator, 30 Nov and 1 Dec, "do both": send it at once without his name, and keep trying as his
  describe('the sign-in check itself failed (a database fault)', () => {
    const down = { sessionUnknown: true };
    const claim = (row: { id: string }, who: string) => cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2 WHERE id = $1`, [row.id, who]);
    it('goes at once, top tier, without a name, and the phone is told to go on trying as his', async () => {
      const a = await man(), r = await press(null, { pageHandle: a.handle }, down);
      expect(r.status).toBe(200); expect(r.rows).toEqual([expect.objectContaining({ raised_by: null, severity_tier: 1, status: 'broadcast' })]);
      expect(r.body).toEqual({ ok: true, tier: 1, named: false, line: 'sentNoReply', again: true, helpUrl: '/help' });
      const still = await press(null, { clientRef: r.clientRef, pageHandle: a.handle }, down);
      expect([still.rows.length, still.body.again]).toEqual([1, true]);
    });
    it('the check works again: the same request gets his name, once, in its place, and he is told it is his', async () => {
      const a = await man(), first = await press(null, { pageHandle: a.handle }, down);
      const kept = await press(a, { clientRef: first.clientRef, queuedBy: a.handle, attemptedSeconds: 60 });
      expect(kept.rows).toEqual([expect.objectContaining({ id: first.rows[0].id, raised_by: a.accountId, status: 'broadcast' })]);
      expect(kept.body).toMatchObject({ ok: true, notice: 'Your request for help from 1 minute ago has reached the on-call team.' }); expect(kept.body.again).toBeUndefined();
      const live = await press(a, { pageHandle: a.handle, clientRef: first.clientRef});
      expect(live.rows).toEqual([expect.objectContaining({ raised_by: a.accountId })]); expect(live.body.named).not.toBe(false);
      const b = await man(), other = await press(b, { clientRef: first.clientRef, pageHandle: a.handle });
      expect(other.rows[0].raised_by, 'never moved to another man').toBe(a.accountId);
    });
    it('somebody has claimed it meanwhile: it still gets his name; one that is his own claim, or closed, does not', async () => {
      const a = await man(), p = await man();
      const x = await press(null, { pageHandle: a.handle }, down); await claim(x.rows[0], p.accountId);
      expect((await press(a, { pageHandle: a.handle, clientRef: x.clientRef })).rows[0].raised_by).toBe(a.accountId);
      const y = await press(null, { pageHandle: a.handle }, down); await claim(y.rows[0], a.accountId);
      expect((await press(a, { pageHandle: a.handle, clientRef: y.clientRef })).rows[0].raised_by).toBeNull();
      const z = await press(null, { pageHandle: a.handle }, down); await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed', closed_at = now() WHERE id = $1`, [z.rows[0].id]).catch(() => cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [z.rows[0].id]));
      expect((await press(a, { pageHandle: a.handle, clientRef: z.clientRef })).rows[0].raised_by).toBeNull();
    });
    it('Crisis features is off: it stays with the team without his name, nothing is recorded, and the phone stops', async () => {
      const a = await man(false), first = await press(null, { pageHandle: a.handle }, down);
      const r = await press(a, { pageHandle: a.handle, clientRef: first.clientRef });
      expect([r.status, r.rows[0].raised_by, r.body.line, r.body.again]).toEqual([200, null, 'sentNoReply', undefined]);
      expect(await onceRecords(a.accountId)).toBe(0);
    });
    it('he had said Yes in the moment: that Yes is recorded when his name goes on', async () => {
      const a = await man(false), first = await press(null, { askedNow: true, pageHandle: a.handle }, down);
      expect((await press(a, { pageHandle: a.handle, clientRef: first.clientRef, askedNow: true })).rows[0].raised_by).toBe(a.accountId);
      expect(await onceRecords(a.accountId)).toBe(1);
    });
    it('another man is signed in on this phone by then, or nobody is: it never gets a name', async () => {
      const a = await man(), b = await man(), first = await press(null, { pageHandle: a.handle }, down);
      expect((await press(b, { clientRef: first.clientRef, pageHandle: a.handle })).rows[0].raised_by).toBeNull();
      expect((await press(b, { clientRef: first.clientRef, queuedBy: a.handle })).status).toBe(409);
      const out = await press(null, { clientRef: first.clientRef });
      expect([out.rows[0].raised_by, out.body.again]).toEqual([null, undefined]);
    });
    it('"I\'m not him" wins over a name that comes later, in every order', async () => {
      const a = await man();
      for (const locals of [down, {}]) { // said while the check still fails, or once somebody is signed in
        const first = await press(null, { pageHandle: a.handle }, down);
        expect((await press(locals === down ? null : a, { clientRef: first.clientRef, pageHandle: a.handle, notHim: true }, locals)).body.again).toBeUndefined();
        for (const late of [{ pageHandle: a.handle }, { queuedBy: a.handle }]) expect((await press(a, { clientRef: first.clientRef, ...late })).rows).toEqual([expect.objectContaining({ raised_by: null })]);
        expect(await auditOf(first.rows[0].id)).not.toContain(a.accountId);
      }
      const named = await press(null, { pageHandle: a.handle }, down);
      expect((await press(a, { clientRef: named.clientRef, pageHandle: a.handle })).rows[0].raised_by).toBe(a.accountId);
      expect((await press(a, { clientRef: named.clientRef, pageHandle: a.handle, notHim: true })).rows[0].raised_by).toBeNull();
      expect((await press(a, { clientRef: named.clientRef, queuedBy: a.handle })).rows[0].raised_by, 'an old copy never puts it back').toBeNull();
      const none = await press(null, { notHim: true }, down); expect([none.status, none.body.again]).toEqual([200, undefined]);
      expect((await press(a, { clientRef: none.clientRef, pageHandle: a.handle })).rows[0].raised_by).toBeNull();
    });
    it('a page that does not say whose it is never gives it a name', async () => {
      const a = await man(), first = await press(null, {}, down);
      expect((await press(a, { clientRef: first.clientRef })).rows[0].raised_by).toBeNull();
    });
    it('the name and "I\'m not him" at the same moment, many times: the name never stays', async () => {
      const a = await man();
      for (let n = 0; n < 12; n++) { const first = await press(null, { pageHandle: a.handle }, down); await Promise.all([press(a, { clientRef: first.clientRef, pageHandle: a.handle }), press(a, { clientRef: first.clientRef, pageHandle: a.handle, notHim: true })]); expect((await cl.query('SELECT raised_by FROM clinical.crisis_tickets WHERE client_ref = $1', [first.clientRef])).rows[0].raised_by).toBeNull(); }
    });
    it('the check: one sent while he was simply signed out never gets his name later', async () => {
      const a = await man(), first = await press(null);
      expect((await press(a, { pageHandle: a.handle, clientRef: first.clientRef })).rows[0].raised_by).toBeNull();
    });
  });

  it('kept from before, and he signs in: raised as his, and he is told how old it is', async () => {
    const a = await man();
    for (const [attemptedSeconds, age] of [[600, '10 minutes'], [7200, '2 hours'], [259200, '3 days']] as const) {
      const r = await press(a, { queuedBy: a.handle, attemptedSeconds });
      expect(r.rows).toEqual([expect.objectContaining({ raised_by: a.accountId })]);
      expect(r.body.notice).toBe(`Your request for help from ${age} ago has reached the on-call team.`);
    }
    expect((await press(a, { pageHandle: a.handle })).body.notice, 'pressed just now: no such line').toBeUndefined();
  });

  it('F300: a kept copy is never sent for him while nobody is signed in, and the phone is told to keep it: 401, not the final 409', async () => {
    const a = await man();
    const r = await press(null, { queuedBy: a.handle });
    expect([r.status, r.body.reason, r.body.helpUrl, r.rows]).toEqual([401, 'signed_out', '/help', []]);
    expect((await press(a, { queuedBy: a.handle, clientRef: r.clientRef })).rows, 'he signs in: it is raised as his').toEqual([expect.objectContaining({ raised_by: a.accountId })]);
  });

  it('F300: the look at his session failed: a kept copy is "try again", never final', async () => {
    const a = await man();
    const r = await press(null, { queuedBy: a.handle }, { sessionUnknown: true });
    expect([r.status, r.body.reason, r.rows]).toEqual([503, 'store_unavailable', []]);
  });

  it('F300: another man signed in still gets the 409, and nothing is stored', async () => {
    const [a, b] = [await man(), await man()], r = await press(b, { queuedBy: a.handle });
    expect([r.status, r.body.reason, r.rows]).toEqual([409, 'queued_by_someone_else', []]);
  });

  it('F335: the team has his request, its answer was lost, and he turned Crisis features off since: it was sent, as his, never "refused", and nothing is recorded', async () => {
    const a = await man(), first = await press(a, { pageHandle: a.handle });
    await id.recordConsent(a.accountId, 'crisis_features', false);
    const audits = await auditOf(first.rows[0].id);
    for (const again of [{ pageHandle: a.handle }, { queuedBy: a.handle, attemptedSeconds: 600 }]) {
      const r = await press(a, { ...again, clientRef: first.clientRef });
      expect([r.status, r.body.ok, r.body.named, r.body.ticketId]).toEqual([200, true, undefined, first.rows[0].id]);
      expect(r.rows).toEqual(first.rows);
    }
    expect([await onceRecords(a.accountId), await auditOf(first.rows[0].id)]).toEqual([0, audits]);
    expect((await press(a, { pageHandle: a.handle })).body.reason, 'a new request still asks him').toBe('consent_required');
  });
});
