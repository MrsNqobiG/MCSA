import { onceRef } from '../../src/lib/server/security/ref';
import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L948: his phone's clock was changed while an answer or a request waited on it. Nobody knows when he pressed, so no record, receipt or
 * file of his may hold a made-up time; and his "yes" is not lost to the "no" that joining wrote for a switch he left off. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_MONITOR);
if (!HAVE_DB) console.error('TIER-1 wait-not-known SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a wait nobody can date (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); rights = await import('../../src/lib/server/rights');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });
  const man = async () => {
    const r = await id.signUp({ handle: 'wk_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed'); return r.accountId;
  };
  const say = (a: string, granted: boolean, phone: object) => id.recordConsent(a, 'crisis_features', granted, { clientRef: randomUUID(), ...phone });
  const recent = (t: unknown) => Math.abs(Date.now() - new Date(t as string).getTime()) < 60_000;
  const YEAR = 366 * 86400;

  it.each([['the phone says so', { ageUnknown: true }], ['a wait that cannot be true', { queuedSeconds: YEAR + 1 }]])('a yes, %s: it turns nothing on, and leaves no record; a yes with a known age does, and it stays on after one like that', async (_w, phone) => {
    const a = await man(); expect(await id.hasConsent(a, 'crisis_features')).toBe(false);
    await say(a, true, phone); expect(await id.hasConsent(a, 'crisis_features')).toBe(false);
    const rows = async () => (await owner.query(`SELECT source FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_features' AND granted`, [a])).rows;
    expect(await rows()).toEqual([]);
    await say(a, true, { queuedSeconds: YEAR + 60 }); expect(await rows(), 'an age that cannot be true is not known either').toEqual([]);
    await say(a, false, { queuedSeconds: 2 * YEAR }); const no = (await owner.query(`SELECT captured_at, derived_from FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_features' ORDER BY id DESC LIMIT 1`, [a])).rows[0];
    expect([recent(no.captured_at), no.derived_from], 'a no counts from when it came, and says so').toEqual([true, 'queued on device, wait not known']);
    await say(a, true, {}); await say(a, true, phone); expect(await id.hasConsent(a, 'crisis_features')).toBe(true); expect(await rows()).toEqual([{ source: 'app' }]);
  });
  it('the longest wait that can be true is still taken as said; an answer given with signal holds no note at all', async () => {
    const a = await man(), last = async () => (await owner.query(`SELECT source, derived_from FROM operational.consent_records WHERE account_id = $1 ORDER BY id DESC LIMIT 1`, [a])).rows[0];
    await say(a, false, { queuedSeconds: YEAR }); expect(await last()).toEqual({ source: 'offline_queue', derived_from: `queued on device ${YEAR}s` });
    await say(a, false, {}); expect(await last()).toEqual({ source: 'app', derived_from: null });
    await say(a, false, { wordingVersion: 'made up' }); expect(await last()).toEqual({ source: 'app', derived_from: 'words on his phone not known' });
    await say(a, false, { queuedSeconds: 5, wordingVersion: 'made up' }); expect(await last()).toEqual({ source: 'offline_queue', derived_from: 'queued on device 5s; words on his phone not known' });
  });
  it('a "no" he gave himself still wins over it, whenever he gave it; and a later no always takes effect', async () => {
    const a = await man(); await say(a, true, {}); await say(a, false, {});
    await say(a, true, { ageUnknown: true }); expect(await id.hasConsent(a, 'crisis_features')).toBe(false);
    await say(a, true, {}); await say(a, false, { ageUnknown: true }); expect(await id.hasConsent(a, 'crisis_features')).toBe(false);
  });
  it('a yes that surely came before joining wrote its "no" cannot be: a real wait is still measured', async () => {
    const a = await man(); await say(a, true, {}); await say(a, false, {});
    await say(a, true, { queuedSeconds: 3600 }); expect(await id.hasConsent(a, 'crisis_features'), 'an hour old, before his no').toBe(false);
  });
  it('a yes whose time is known, and lies before the account was made, is not his: the same handle may be a new account', async () => {
    const a = await man(); await say(a, true, { queuedSeconds: 3 * 86400 });
    expect(await id.hasConsent(a, 'crisis_features')).toBe(false);
    expect((await owner.query(`SELECT count(*)::int AS n FROM operational.consent_records c JOIN operational.accounts o ON o.id = c.account_id WHERE c.account_id = $1 AND c.captured_at < o.created_at`, [a])).rows[0].n).toBe(0);
  });
  it('his yes for one help request: a time we cannot use is not made up, and the record says so', async () => {
    const a = await man(), version = (await import('../../src/lib/server/consent-wording')).wordings().get('crisis_request_once')!.version, of = async (at: Date | null, unknown?: boolean, shown: string | undefined = version) => { const ref = randomUUID(); await id.recordOnceConsent(a, 'crisis_request_once', ref, at, unknown, shown); return (await owner.query(`SELECT source, wording_version, captured_at FROM operational.consent_records WHERE account_id = $1 AND purpose = 'crisis_request_once' ORDER BY id DESC LIMIT 1`, [a])).rows[0]; };
    const NOT = 'asked-in-the-moment, time not known', YES = 'asked-in-the-moment';
    const known = await of(new Date(Date.now() - 600_000)); expect(known.source).toBe(YES); expect(recent(known.captured_at)).toBe(false);
    expect((await of(null)).source, 'pressed now').toBe(YES);
    expect((await of(null, true)).source).toBe(NOT);
    // SG2: the words his phone showed, where we published them for this question; else ours of today, and never a claim that he saw those
    await owner.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ('older-once', 'crisis_request_once', 'older words'), ('older-other', 'crisis_features', 'other words') ON CONFLICT DO NOTHING`);
    expect(await of(null, false, 'older-once')).toMatchObject({ source: YES, wording_version: 'older-once' });
    for (const bad of ['made up', 'older-other', '']) expect(await of(null, true, bad)).toMatchObject({ source: 'asked-in-the-moment, words on his phone not known, time not known', wording_version: version });
    { const ref = randomUUID(), logged = async () => (await owner.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'consent.changed' AND meta ? 'once' ORDER BY id`, [a])).rows.map((r) => r.meta), before = (await logged()).length;
      expect([await id.recordOnceConsent(a, 'crisis_request_once', ref, new Date()), await id.recordOnceConsent(a, 'crisis_request_once', ref, new Date())], 'the same yes twice is one record').toEqual([true, false]);
      expect((await logged()).slice(before)).toEqual([{ purpose: 'crisis_request_once', granted: true, once: true }]); }
    { const ref = randomUUID(); await id.recordOnceConsent(a, 'crisis_request_once', ref, null); expect((await owner.query(`SELECT source FROM operational.consent_records WHERE derived_from = $1`, [onceRef(a, ref)])).rows).toEqual([{ source: 'asked-in-the-moment, words on his phone not known' }]); }
    for (const ago of [25 * 3600, YEAR]) { const r = await of(new Date(Date.now() - ago * 1000)); expect(r.source, 'a wait that is known').toBe(YES); expect(recent(new Date(r.captured_at).getTime() + ago * 1000)).toBe(true); }
    for (const [at, u] of [[new Date(Date.now() - (YEAR + 3600) * 1000), false], [new Date(Date.now() + 60_000), false], [new Date(Date.now() - 5000), true]] as const) { const r = await of(at, u); expect(r.source).toBe(NOT); expect(recent(r.captured_at)).toBe(true); }
  });
  it('his own file: no time where none is known, how long his request and check-in waited, and nothing else kept beside them', async () => {
    const a = await man(); await say(a, false, { ageUnknown: true }); await id.recordOnceConsent(a, 'crisis_request_once', randomUUID(), null, true);
    const { raiseTicket } = await import('../../src/lib/server/triage'), { storeCheckin } = await import('../../src/lib/server/checkin');
    for (const meta of [{ attemptedSeconds: 7200, floodGroup: 'not-for-him', pressedSeconds: 0 }, { ageUnknown: true, yesSeconds: 60, pressedSeconds: 30 }, { yesSeconds: -1, pressedSeconds: -1 }, { attemptedSeconds: 9, yesSeconds: 0 }]) await raiseTicket({ source: 'help', raisedBy: a, hint: 'not_safe', clientRef: randomUUID(), meta } as never);
    for (const [ref, wait] of [[randomUUID(), 600], [randomUUID(), 'unknown'], [randomUUID(), undefined]] as const) await storeCheckin(a, 'okay', wait as never, ref);
    const file = (await rights.exportData(a))!, text = JSON.stringify(file);
    expect(text).not.toContain('not-for-him'); expect(file.notice, 'nor that nothing of his is counted').toContain('a request for a person had waited on a phone'); expect(file.notice).toContain('we cannot list them here');
    const waits = (rows: unknown) => (rows as { waitedOnYourPhone?: string }[]).map((r) => r.waitedOnYourPhone);
    expect(waits(file.helpRequests)).toEqual(['7200 seconds', 'yes, we do not know for how long', undefined, '9 seconds']);
    const yes = (file.helpRequests as { at: Date; youSaidYesToSendingIt?: string }[]).map((r) => r.youSaidYesToSendingIt && Date.parse(r.youSaidYesToSendingIt) ? (r.at.getTime() - Date.parse(r.youSaidYesToSendingIt)) / 1000 : r.youSaidYesToSendingIt);
    expect(yes, 'the staff see when he said yes, so he does').toEqual([undefined, 60, 'we do not know when', 0]);
    const again = (file.helpRequests as { at: Date; youPressedAgain?: string }[]).map((r) => { const t = Date.parse(r.youPressedAgain ?? ''); return t ? (r.at.getTime() - t) / 1000 : r.youPressedAgain; }); expect(again, 'they see when he pressed again, so he does').toEqual([0, 30, 'we do not know when', undefined]);
    expect(file.notice).toContain('the kind of phone, about how long it had waited, and the quarter of an hour');
    expect(waits(file.checkIns)).toEqual(expect.arrayContaining(['600 seconds', 'yes, we do not know for how long', undefined]));
    const said = (file.consentHistory as { purpose: string; granted: boolean; said_at: unknown; note: string }[]);
    const late = said.find((r) => r.purpose === 'crisis_features' && r.said_at === null)!, once = said.find((r) => r.purpose === 'crisis_request_once')!;
    expect([late.said_at, late.note]).toEqual([null, 'we do not know when you said this: it waited on your phone']);
    expect([once.said_at, once.note]).toEqual([null, 'asked in the moment, for one help request; not a setting; we do not know when you said this: it waited on your phone; these are our words of that day: we do not know which words your phone showed']);
    const plain = said.find((r) => r.purpose === 'notice_read')!; expect(recent(plain.said_at)).toBe(true); expect(plain.note || null).toBeNull();
  });
  it('his own file: presses that came once the team had the request are in it, each with its time; a request with none says nothing', async () => {
    const a = await man(), triage = await import('../../src/lib/server/triage'), refs = [randomUUID(), randomUUID()]; for (const clientRef of refs) await triage.raiseTicket({ source: 'help', raisedBy: a, hint: 'not_safe', clientRef });
    await owner.query(`UPDATE clinical.ticket_events SET at = at - interval '1 hour' WHERE ticket_id IN (SELECT id FROM clinical.crisis_tickets WHERE raised_by = $1)`, [a]); await triage.notePress(refs[0], 600); await triage.notePress(refs[0], -1);
    const got = ((await rights.exportData(a))!.helpRequests as { youPressedAgainOnceWeHadIt?: string[] }[]).map((r) => r.youPressedAgainOnceWeHadIt); expect(got[1]).toBeUndefined(); expect(got[0]).toHaveLength(2);
    expect(recent(new Date(got[0]![0]).getTime() + 600_000)).toBe(true); expect(got[0]![1]).toBe('we do not know when');
  });
  it('a receipt says "When we got it", so it shows when it came, not when he said it', async () => {
    const a = await man(); await say(a, true, { queuedSeconds: 7200 });
    const { receipts } = await import('../../src/lib/server/receipts');
    expect((await receipts(a)).every((r) => recent(r.at))).toBe(true);
  });

  it('a monitor tick that fails keeps what it had counted for the next one', async () => {
    const m = await import('../../src/lib/server/metrics'), { monitorTick } = await import('../../src/lib/server/monitor'), { getPool } = await import('../../src/lib/server/db');
    m.snapshotAndReset(); m.recordFailOpen('sweep_failed'); m.recordTicketEndpoint(500); m.recordTicketEndpoint(200); m.recordShed('decorative');
    const pool = getPool('monitor'), real = pool.connect.bind(pool);
    pool.connect = (async () => { const c = await real(), q = c.query.bind(c) as (...a: unknown[]) => unknown; c.query = ((...a: unknown[]) => (a[0] === 'COMMIT' ? Promise.reject(new Error('Query read timeout')) : q(...a))) as never; return c; }) as never;
    try { await expect(monitorTick(new Date())).rejects.toThrow('timeout'); } finally { pool.connect = real as never; }
    m.recordFailOpen('sweep_failed');
    const s = m.snapshotAndReset();
    expect([s.failOpen.sweep_failed, s.ticketEndpoint, s.load.shed.decorative]).toEqual([2, { requests: 2, errors: 1 }, 1]);
  });
  it('a connection whose query timed out is closed, never handed on; after any other failure it is given back clean', async () => {
    const { giveBack, getPool } = await import('../../src/lib/server/db'), pool = getPool('monitor');
    const pid = async (c: pg.PoolClient) => (await c.query('SELECT pg_backend_pid() p')).rows[0].p;
    const a = await pool.connect(), pa = await pid(a); await a.query('BEGIN'); await giveBack(a, new Error('Query read timeout'));
    const b = await pool.connect(), pb = await pid(b); expect(pb).not.toBe(pa);
    await b.query('BEGIN'); await b.query('SELECT nothing').catch(() => {}); await giveBack(b, new Error('column "nothing" does not exist'));
    const c = await pool.connect(); try { expect((await c.query('SELECT 1 AS one')).rows[0].one).toBe(1); } finally { c.release(); }
  });
});
