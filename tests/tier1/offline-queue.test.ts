import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import triageCfg from '../../config/triage.v0.json';
import { withoutIds } from '../helpers/without-ids';

/**
 * G1 (gap report, 30 Sep; the approved device-storage policy, Gate 0.5): the server half of the
 * on-device queue. A check-in that waited on the phone arrives with `queuedSeconds`:
 *  - it is stored with provenance saying so (source 'offline_queue', how long it waited);
 *  - an escalating mood is routed EXACTLY as a live one (same tier, same queue), and the ticket's
 *    event tells the human how late it is — the build does not decide whether late ones should
 *    escalate (clinician item, ledger L61);
 *  - consent is checked at arrival: withdrawn since → refused, nothing stored, no ticket;
 *  - the delay never reaches the audit log (the event, never health state).
 * The phone half (encryption, flush on open, wipe on log-out) is tests/e2e/offline-queue.spec.ts.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 offline-queue SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('offline queue — server contract (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let checkin: typeof import('../../src/lib/server/checkin');
  let cl: pg.Pool, au: pg.Pool;

  const join = async () => {
    const res = await id.signUp({ handle: 'Q_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId;
  };
  const checkinsOf = async (acct: string) =>
    (await cl.query('SELECT source, derived_from FROM clinical.checkins WHERE account_ref = $1 ORDER BY at', [acct])).rows;
  const ticketsOf = async (acct: string) =>
    (await cl.query(
      `SELECT t.severity_tier, t.status, e.meta FROM clinical.crisis_tickets t
         JOIN clinical.ticket_events e ON e.ticket_id = t.id AND e.kind = 'created'
        WHERE t.raised_by = $1 ORDER BY t.created_at`, [acct])).rows;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    checkin = await import('../../src/lib/server/checkin');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([cl.end(), au.end()]); };
  });

  it('a live check-in keeps its old provenance (source app, nothing derived)', async () => {
    const acct = await join();
    expect(await checkin.storeCheckin(acct, 'okay')).toEqual({ ok: true });
    expect(await checkinsOf(acct)).toEqual([{ source: 'app', derived_from: null }]);
  });

  it('what is refused stores nothing; the same check-in sent twice is stored, routed and logged once', async () => {
    const acct = await join(), ref = randomUUID(), { default: cfg } = await import('../../config/triage.v0.json'), heavy = (cfg.checkinEscalates as string[])[0];
    expect(await checkin.storeCheckin(acct, 'nonsense')).toEqual({ ok: false, reason: 'bad_mood' });
    await id.recordConsent(acct, 'special_info_feelings', false);
    expect(await checkin.storeCheckin(acct, heavy)).toEqual({ ok: false, reason: 'consent_required' });
    expect([await checkinsOf(acct), await ticketsOf(acct)]).toEqual([[], []]);
    await id.recordConsent(acct, 'special_info_feelings', true);
    const map = vi.spyOn(await import('../../src/lib/server/majita-map'), 'countOnMap');
    expect([await checkin.storeCheckin(acct, heavy, undefined, ref), await checkin.storeCheckin(acct, heavy, undefined, ref)]).toEqual([{ ok: true, inList: true }, { ok: true, inList: true }]);
    expect([(await checkinsOf(acct)).length, (await ticketsOf(acct)).map((t) => [t.meta.source, t.meta.hint, 'ageUnknown' in t.meta, 'queuedSeconds' in t.meta])]).toEqual([1, [['checkin', heavy, false, false]]]);
    const row = (await cl.query('SELECT id FROM clinical.checkins WHERE account_ref = $1', [acct])).rows[0].id;
    expect(map.mock.calls.filter((c) => c[0] === acct), 'counted once, under its own id').toEqual([[acct, row]]);
    map.mockRestore();
    expect((await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'checkin.recorded'`, [acct])).rows).toEqual([{ meta: {} }]);
    expect(await checkin.storeCheckin(acct, 'okay')).toEqual({ ok: true });
    expect((await ticketsOf(acct)).length, 'an ordinary one raises nothing').toBe(1);
  });

  it('a queued check-in is stored with provenance saying it waited, and for how long', async () => {
    const acct = await join();
    expect(await checkin.storeCheckin(acct, 'okay', 5400)).toEqual({ ok: true });
    expect(await checkinsOf(acct)).toEqual([{ source: 'offline_queue', derived_from: 'queued on device 5400s' }]);
  });

  it('L948: his clock was changed while it waited: dated when it came, and it says that the wait is not known', async () => {
    const acct = await join();
    expect(await checkin.storeCheckin(acct, 'okay', 'unknown')).toEqual({ ok: true });
    expect(await checkinsOf(acct)).toEqual([{ source: 'offline_queue', derived_from: 'queued on device, wait not known' }]);
    expect(await waits(acct)).toEqual([0]);
  });
  it('L948: a heavy one like that still reaches a person, and tells them the same', async () => {
    const heavy = triageCfg.checkinEscalates[0], acct = await join();
    expect(await checkin.storeCheckin(acct, heavy, 'unknown')).toEqual({ ok: true, inList: true });
    const { rows } = await cl.query(`SELECT e.meta FROM clinical.ticket_events e JOIN clinical.crisis_tickets t ON t.id = e.ticket_id WHERE t.raised_by = $1 AND e.kind = 'created'`, [acct]);
    expect(rows).toHaveLength(1);
    expect(rows[0].meta.ageUnknown).toBe(true);
    expect(rows[0].meta).not.toHaveProperty('queuedSeconds');
  });

  /** seconds between when he tapped (captured_at) and when we got it (at) */
  const waits = async (acct: string): Promise<number[]> =>
    (await cl.query('SELECT round(extract(epoch FROM at - captured_at))::int AS s FROM clinical.checkins WHERE account_ref = $1 ORDER BY at', [acct])).rows.map((r) => r.s);

  it('F62: when he tapped is kept as a time of its own, not only in words; a live one has no gap', async () => {
    const acct = await join();
    await checkin.storeCheckin(acct, 'okay');
    await checkin.storeCheckin(acct, 'okay', 5400);
    expect(await waits(acct)).toEqual([0, 5400]);
  });

  it('F62: the migration dates older kept check-ins from their words, once, and leaves every other one alone', async () => {
    const acct = await join();
    await checkin.storeCheckin(acct, 'okay');
    // as they were stored before: one that waited 3 hours, and one whose words are not ours
    for (const words of ['queued on device 10800s', 'queued on device 99999999999999s', 'something else'])
      await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source, derived_from) SELECT account_ref, mood_enc, 'offline_queue', $2 FROM clinical.checkins WHERE account_ref = $1 LIMIT 1`, [acct, words]);
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      const sql = readFileSync('db/migrations/0054_checkin_times.sql', 'utf8');
      await owner.query(sql);
      await owner.query(sql);
    } finally { await owner.end(); }
    expect((await waits(acct)).sort((x, y) => x - y)).toEqual([0, 0, 0, 10800]);
  });

  it('F62: "did he check in today?" and "today\'s check-ins" each have an index to use', async () => {
    const { rows } = await cl.query(`SELECT indexdef FROM pg_indexes WHERE schemaname = 'clinical' AND tablename = 'checkins'`);
    const defs = rows.map((r) => r.indexdef as string).join('\n');
    expect(defs).toContain('(account_ref, at)');
    expect(defs).toContain('(at)');
  });

  it('a queued escalating check-in is routed exactly like a live one, and the ticket says how late it is', async () => {
    const live = await join(), late = await join();
    await checkin.storeCheckin(live, 'heavy');
    await checkin.storeCheckin(late, 'heavy', 7200);
    const [a] = await ticketsOf(live), [b] = await ticketsOf(late);
    expect(b.severity_tier).toBe(a.severity_tier);
    expect(b.status).toBe(a.status);
    expect(a.meta.queuedSeconds).toBeUndefined();
    expect(b.meta.queuedSeconds).toBe(7200);
  });

  it('consent is checked at arrival: withdrawn while the check-in waited → refused, nothing stored, no ticket', async () => {
    const acct = await join();
    await id.recordConsent(acct, 'special_info_feelings', false);
    expect(await checkin.storeCheckin(acct, 'heavy', 600)).toEqual({ ok: false, reason: 'consent_required' });
    expect(await checkinsOf(acct)).toEqual([]);
    expect(await ticketsOf(acct)).toEqual([]);
  });

  it('the delay never reaches the audit log', async () => {
    const acct = await join();
    await checkin.storeCheckin(acct, 'heavy', 4321);
    const rows = (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1`, [acct])).rows;
    expect(rows.length).toBeGreaterThan(0);
    expect(withoutIds(rows)).not.toMatch(/4321|queued|offline_queue|heavy/);
  });
});
