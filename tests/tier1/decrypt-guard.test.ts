import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import monitorCfg from '../../config/monitor.v0.json';
import { onlyOnTestDb } from '../helpers/test-db';

/**
 * L352 (post-demo prompt, workstream 6 item 3; screen AD-18 "Decryption monitor"): one field at a time is care, many
 * at once is something else. A staff account that reads help-request content past the rate is HELD: the read that
 * crosses the rate is refused, and every later one until a DIFFERENT admin releases the hold with a typed reason.
 * The monitor screen shows counts, never content, never a staff account id or a ticket id. The rate is the auditor's
 * (OPEN): the build reads the monitor's existing per-actor ceiling and says so. The help path is never touched: a held
 * expert can still claim a ticket. Written before the implementation; review cases added (10 Nov). Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
onlyOnTestDb(HAVE_DB, 'decrypt-guard'); // it locks the whole database
if (!HAVE_DB) console.error('TIER-1 decrypt-guard SKIPPED: database not configured. Not closable on a skip.');

const dv = (monitorCfg as any).detectors.decrypt_volume;
const LIMIT = dv.hardCeilingPerActor as number;

describe.skipIf(!HAVE_DB)('decryption monitor and hold (Tier 1)', () => {
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let audit: typeof import('../../src/lib/server/audit');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool, owner: pg.Pool;
  const made: string[] = [];
  const staff = (role = 'expert') => { const s = { accountId: randomUUID(), role }; made.push(s.accountId); return s; };
  const reads = async (actor: string, n: number, agoSeconds = 0) => {
    for (let i = 0; i < n; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'clinical.decrypt', $2, now() - make_interval(secs => $3))`, [actor, JSON.stringify({ ticketId: randomUUID(), reason: 'synthetic' }), agoSeconds]);
  };
  const holds = async (a: string) => (await op.query(`SELECT id, reads_in_window, released_at FROM operational.staff_holds WHERE account_id = $1 ORDER BY held_at`, [a])).rows;

  beforeAll(async () => {
    guard = await import('../../src/lib/server/decrypt-guard');
    audit = await import('../../src/lib/server/audit');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    // S5's overall ceiling would lock everything down part-way through this file (it reads past it on purpose);
    // the per-account hold is what this file tests, so the overall rule is moved out of the way and any lockdown ended
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
    await owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`); // two votes first: the database refuses to end a lockdown without two
  });
  afterAll(async () => {
    // release every hold this file opened (as the owner, by a made-up admin), so no later run meets a leftover
    await owner.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = gen_random_uuid(), release_note = 'test cleanup' WHERE released_at IS NULL AND account_id = ANY($1::uuid[])`, [made]);
    guard._setOverallCeilingForTests(null);
    await Promise.all([op.end(), cl.end(), au.end(), owner.end()]);
  });
  beforeEach(() => guard._resetForTests());

  it('the rate comes from the existing per-actor ceiling (config), and it is a number', () => {
    expect(typeof LIMIT).toBe('number');
    expect(guard.decryptRate().perWindow).toBe(LIMIT);
  });

  it('reads under the rate are allowed; the read past it is refused and the account is held', async () => {
    const ex = staff();
    await reads(ex.accountId, LIMIT - 1);
    const ticketId = randomUUID();
    expect(await guard.beforeDecrypt(ex, { ticketId, reason: 'first contact (synthetic)' })).toEqual({ ok: true });
    // the granted read is in the log before the answer, with its ticket and reason
    const logged = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'clinical.decrypt' AND meta->>'ticketId' = $2`, [ex.accountId, ticketId])).rows;
    expect(logged).toHaveLength(1);
    expect(logged[0].meta.reason).toBe('first contact (synthetic)');
    guard._resetForTests(); // the log is the count from here, not this process's floor
    expect(await guard.beforeDecrypt(ex)).toEqual({ ok: false, held: true });
    expect((await au.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'clinical.decrypt'`, [ex.accountId])).rows[0].n).toBe(LIMIT); // a refused read is not logged as a read
    const h = await holds(ex.accountId);
    expect(h).toHaveLength(1);
    expect(h[0].reads_in_window).toBe(LIMIT);
    expect(h[0].released_at).toBeNull();
    expect(await guard.beforeDecrypt(ex)).toEqual({ ok: false, held: true }); // held: refused even for one more
    expect(await guard.beforeDecrypt(staff())).toEqual({ ok: true }); // another staff member is unaffected
  });

  it('L942: the words are first opened after every refusal; words that do not open are no read, spend nothing and are on record', async () => {
    const opens = vi.fn(() => false), of = async (a: string) => (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 ORDER BY chain_seq`, [a])).rows;
    const LOST = { ok: false, held: false, lockdown: false, lost: true, once: false };
    const ex = staff(), ticketId = randomUUID(), ask = (o = opens, who = ex) => guard.beforeDecrypt(who, { ticketId, reason: 'synthetic', claimed: true, opens: o });
    for (let i = 0; i < LIMIT + 2; i++) expect(await ask(), 'never held for words he was not given').toEqual(LOST);
    expect([...new Set((await of(ex.accountId)).map((e) => e.event_type))]).toEqual(['clinical.not_opened']);
    expect((await of(ex.accountId))[0].meta).toEqual({ ticketId, reason: 'synthetic', role: 'expert' });
    expect(await ask(vi.fn(() => true))).toEqual({ ok: true });
    // held: nothing is opened at all
    const held = staff(); await reads(held.accountId, LIMIT);
    expect(await ask(opens, held)).toEqual({ ok: false, held: true }); // past the rate
    opens.mockClear();
    expect(await ask(opens, held)).toEqual({ ok: false, held: true });
    expect(opens).not.toHaveBeenCalled();
    // a registration number or a question that does not open keeps its own name
    for (const [kind, event, key] of [['registration', 'registration.not_opened', 'accountId'], ['question', 'question.not_opened', 'questionId']] as const) {
      const who = staff('moderator'), subject = randomUUID();
      expect(await guard.beforeDecrypt(who, { kind, subject, reason: 'synthetic', opens }), kind).toEqual(LOST);
      expect(await of(who.accountId)).toEqual([{ event_type: event, meta: { [key]: subject, reason: 'synthetic', role: 'moderator' } }]);
    }
    for (const [kind, key] of [['registration', 'accountId'], ['question', 'questionId']] as const) { // nobody named: still on record
      const who = staff('moderator'); expect(await guard.beforeDecrypt(who, { kind, opens })).toEqual(LOST);
      expect((await of(who.accountId)).map((e) => e.meta)).toEqual([{ [key]: null, reason: null, role: 'moderator' }]);
    }
    // the guard is blind (no operational store): the same
    const dark = staff(); guard._blindOperationalForTests(true);
    try { expect(await ask(opens, dark)).toEqual(LOST); expect(await ask(vi.fn(() => true), dark)).toEqual({ ok: true });
      // the same conversation read twice: only the second is marked, so it is told apart in his log
      const talk = staff(), t = { ticketId: ticketId.toUpperCase(), reason: 'synthetic', claimed: true, thread: true };
      for (let i = 0; i < 2; i++) expect(await guard.beforeDecrypt(talk, t)).toEqual({ ok: true });
      const meta = { ticketId, reason: 'synthetic', role: 'expert' };
      expect((await of(talk.accountId)).map((e) => e.meta)).toEqual([meta, { ...meta, again: true }]);
    } finally { guard._blindOperationalForTests(false); }
  });

  describe('L942: none of his words open, but what the team wrote to him does', () => {
    const LOST = { ok: false, held: false, lockdown: false, lost: true, once: false };
    const of = async (a: string) => (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 ORDER BY chain_seq`, [a])).rows;
    const thread = (ticketId: string, his: boolean, n: number, more = {}) => ({ ticketId, reason: 'synthetic', claimed: true, thread: true, opens: () => his, replies: () => n, ...more });
    it('it counts like any other read: one past the limit is held, nothing is opened then, and the monitor sees them', async () => {
      const ex = staff(), first = randomUUID();
      expect(await guard.beforeDecrypt(ex, thread(first, false, 3))).toEqual(LOST);
      expect(await of(ex.accountId)).toEqual([{ event_type: 'clinical.replies_read', meta: { ticketId: first, reason: 'synthetic', role: 'expert', repliesShown: 3 } }]);
      for (let i = 1; i < LIMIT; i++) expect(await guard.beforeDecrypt(ex, thread(randomUUID(), false, 1))).toEqual(LOST);
      guard._resetForTests(); // a restart: the record is what counts
      // the same conversation again counts once, also at the limit, and says so; then the next man's is one too many
      expect(await guard.beforeDecrypt(ex, thread(first, false, 3))).toEqual(LOST);
      expect((await of(ex.accountId)).at(-1).meta).toMatchObject({ ticketId: first, again: true });
      const { runDetectors } = await import('../../src/lib/server/monitor-core.js'), mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
      try { expect(await runDetectors({ q: (sql: string, p?: unknown[]) => mon.query(sql, p), now: new Date(Date.now() + 1000), cfg: monitorCfg, metrics: {}, only: ['decrypt_volume'] } as never)).not.toEqual([]); } finally { await mon.end(); }
      const opens = vi.fn(() => false);
      expect(await guard.beforeDecrypt(ex, { ...thread(randomUUID(), false, 1), opens })).toEqual({ ok: false, held: true });
      expect(opens).not.toHaveBeenCalled(); expect(await holds(ex.accountId)).toHaveLength(1);
    });
    it('the first time his own words open is a read of its own; from then on it is one conversation', async () => {
      const ex = staff(), t = randomUUID();
      for (const reset of [false, true]) {
        await guard.beforeDecrypt(ex, thread(t, false, 1)); if (reset) guard._resetForTests();
        expect(await guard.beforeDecrypt(ex, thread(t, true, 1))).toEqual({ ok: true });
      }
      expect((await of(ex.accountId)).map((e) => [e.event_type, e.meta.again ?? false])).toEqual([['clinical.replies_read', false], ['clinical.decrypt', false], ['clinical.replies_read', true], ['clinical.decrypt', true]]);
      // at the limit, words that open for the first time are one too many, although the replies were read before
      const full = staff(), known = randomUUID(); await guard.beforeDecrypt(full, thread(known, false, 1)); await reads(full.accountId, LIMIT - 1);
      expect(await guard.beforeDecrypt(full, thread(known, true, 1))).toEqual({ ok: false, held: true });
    });
    it('no operational store: this server still counts them, and holds past the limit', async () => {
      const ex = staff(), t = randomUUID(); guard._blindOperationalForTests(true);
      try {
        for (let i = 0; i < 2; i++) expect(await guard.beforeDecrypt(ex, thread(t, false, 2))).toEqual(LOST);
        expect((await of(ex.accountId)).map((e) => [e.event_type, e.meta.repliesShown, e.meta.again ?? false])).toEqual([['clinical.replies_read', 2, false], ['clinical.replies_read', 2, true]]);
        expect(await guard.beforeDecrypt(ex, thread(randomUUID(), false, 0)), 'nothing shown: not counted').toEqual(LOST);
        for (let i = 1; i < LIMIT; i++) expect(await guard.beforeDecrypt(ex, thread(randomUUID(), false, 1))).toEqual(LOST);
        expect(await guard.beforeDecrypt(ex, thread(t, false, 2))).toEqual(LOST);
        expect(await guard.beforeDecrypt(ex, thread(t, true, 2)), 'his own words, for the first time, past the limit').toEqual({ ok: false, held: true });
        expect(await guard.beforeDecrypt(ex, thread(randomUUID(), false, 1))).toEqual({ ok: false, held: true });
      } finally { guard._blindOperationalForTests(false); }
    });
    it('different men\'s replies count towards the rule for all staff together', async () => {
      const n = (await owner.query(`SELECT count(DISTINCT coalesce(meta->>'ticketId', id::text))::int n FROM audit.log WHERE event_type IN ('clinical.decrypt', 'clinical.replies_read') AND at > greatest(now() - make_interval(secs => $1), coalesce((SELECT max(ended_at) FROM operational.lockdowns), '-infinity'::timestamptz))`, [dv.windowSeconds])).rows[0].n as number;
      const lock = await import('../../src/lib/server/security/lockdown'); lock._setAdminCountForTests(2); guard._setOverallCeilingForTests(n + 2);
      try {
        await guard.beforeDecrypt(staff(), thread(randomUUID(), false, 1)); await guard.beforeDecrypt(staff(), thread(randomUUID(), false, 1)); await guard.beforeDecrypt(staff(), thread(randomUUID(), false, 1));
        expect(await guard.beforeDecrypt(staff(), { ticketId: randomUUID(), reason: 'synthetic' })).toMatchObject({ ok: false, lockdown: true });
      } finally {
        guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER); lock._setAdminCountForTests(null);
        await owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`);
      }
    });
  });

  it('L942: "has he opened this question?": yes from this server or from the record, never for another man, question or a read that failed', async () => {
    const who = staff('expert'), [q, lostQ, old] = [randomUUID(), randomUUID(), randomUUID()], read = (subject: string, opens?: () => boolean) => guard.beforeDecrypt(who, { kind: 'question', subject, opens });
    expect(await guard.hasOpened(who.accountId, q)).toBe(false);
    expect(await read(q)).toEqual({ ok: true }); // no check asked for: as before
    expect(await read(lostQ, () => false)).toMatchObject({ lost: true });
    const log = vi.spyOn(pg.Pool.prototype, 'query');
    try { expect(await guard.hasOpened(who.accountId.toUpperCase(), q.toUpperCase())).toBe(true); expect(log, 'known here: the record is not asked').not.toHaveBeenCalled(); } finally { log.mockRestore(); }
    expect([await guard.hasOpened(who.accountId, lostQ), await guard.hasOpened(staff().accountId, q)]).toEqual([false, false]);
    // opened before this server started
    const { auditEvent } = await import('../../src/lib/server/audit');
    const before = staff('expert').accountId; await auditEvent(before, 'question.decrypt', { questionId: old }); await auditEvent(before, 'question.not_opened', { questionId: q });
    expect([await guard.hasOpened(before, old), await guard.hasOpened(before, old.toUpperCase()), await guard.hasOpened(before, q)]).toEqual([true, true, false]);
  });

  it('reads older than the window do not count', async () => {
    const ex = staff();
    await reads(ex.accountId, LIMIT + 5, dv.windowSeconds + 60);
    expect(await guard.beforeDecrypt(ex)).toEqual({ ok: true });
    expect(await holds(ex.accountId)).toEqual([]);
  });

  it('reads fired at once cannot all slip under the rate (each granted read is reserved before the next is decided)', async () => {
    const ex = staff();
    await reads(ex.accountId, LIMIT - 2);
    const answers = await Promise.all(Array.from({ length: 5 }, () => guard.beforeDecrypt(ex)));
    expect(answers.filter((a) => a.ok)).toHaveLength(2);
    expect(await holds(ex.accountId)).toHaveLength(1);
  });

  it('only a different admin, with a typed reason, releases a hold; then the count starts again from zero', async () => {
    const ex = staff('admin');
    await reads(ex.accountId, LIMIT);
    expect((await guard.beforeDecrypt(ex)).ok).toBe(false);
    const hold = (await holds(ex.accountId))[0].id;
    expect(await guard.releaseHold(ex, hold, 'it was me')).toEqual({ ok: false, reason: 'not_yourself' });
    const other = staff('admin');
    expect(await guard.releaseHold(other, hold, '   ')).toEqual({ ok: false, reason: 'reason_required' });
    expect(await guard.releaseHold(staff('moderator'), hold, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await guard.releaseHold(other, hold, 'checked with the clinical lead (synthetic)')).toEqual({ ok: true });
    expect(await guard.releaseHold(other, hold, 'again')).toEqual({ ok: false, reason: 'not_found' });
    // a full new window's worth after the release: LIMIT reads allowed, the next one held again (a second hold row)
    await reads(ex.accountId, LIMIT - 1);
    expect(await guard.beforeDecrypt(ex)).toEqual({ ok: true });
    guard._resetForTests();
    expect(await guard.beforeDecrypt(ex)).toEqual({ ok: false, held: true });
    expect((await holds(ex.accountId)).length).toBe(2);
    const ev = (await au.query(`SELECT event_type FROM audit.log WHERE actor = ANY($1) AND event_type IN ('decrypt.held', 'decrypt.released') ORDER BY chain_seq`, [[ex.accountId, other.accountId]])).rows.map((r) => r.event_type);
    expect(ev).toEqual(['decrypt.held', 'decrypt.released', 'decrypt.held']);
  });

  it('the database refuses a self-release, a deleted hold and a changed count', async () => {
    const a = randomUUID();
    made.push(a);
    const id = (await op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 1) RETURNING id`, [a])).rows[0].id;
    await expect(op.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = $2, release_note = 'x' WHERE id = $1`, [id, a])).rejects.toThrow();
    await expect(op.query(`DELETE FROM operational.staff_holds WHERE id = $1`, [id])).rejects.toThrow(/permission/);
    await expect(op.query(`UPDATE operational.staff_holds SET reads_in_window = 0 WHERE id = $1`, [id])).rejects.toThrow(/permission/);
  });

  it('a guard that cannot count lets the read go ahead and counts itself blind (fail-open, logged)', async () => {
    const metrics = await import('../../src/lib/server/metrics');
    metrics.snapshotAndReset();
    expect(await guard.beforeDecrypt({ accountId: 'not-a-uuid-so-the-query-fails', role: 'expert' })).toEqual({ ok: true });
    expect((metrics.snapshotAndReset() as any).failOpen.decrypt_guard_unavailable).toBe(1);
  });

  it('the monitor shows counts and a keyed staff reference only: no account id, no ticket id, no reason', async () => {
    const ex = staff();
    const ticket = randomUUID();
    // the monitor lists the 200 busiest references today; in a shared test database a one-read account can fall off it,
    // so this account is made one of the busiest (earlier reads written straight to the log), then the read under test is added
    // L372: clock-independent. The read under test is logged first; the 60 earlier reads are written at that SAME
    // instant; the monitor is asked about that instant's day. No midnight can fall between them.
    await audit.auditEvent(ex.accountId, 'clinical.decrypt', { ticketId: ticket, reason: 'secret-monitor-reason' });
    const at = (await owner.query(`SELECT max(at) AS at FROM audit.log WHERE actor = $1 AND event_type = 'clinical.decrypt'`, [ex.accountId])).rows[0].at as Date;
    for (let i = 0; i < 60; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'clinical.decrypt', '{}', $2)`, [ex.accountId, at]);
    const m = await guard.decryptMonitor({ at });
    const text = JSON.stringify(m);
    expect(text).not.toContain(ex.accountId);
    expect(text).not.toContain(ticket);
    expect(text).not.toContain('secret-monitor-reason');
    expect(guard.staffRef(ex.accountId)).toMatch(/^S-[0-9a-f]{10}$/);
    expect(m.today.find((r) => r.staffRef === guard.staffRef(ex.accountId))).toMatchObject({ reads: 61, state: 'logged' });
    expect(m.perWindow).toBe(LIMIT);
  });

  it('the monitor counts one SAST calendar day, bounded at both ends, for the day it is asked about (L372)', async () => {
    const ex = staff();
    const w = (iso: string) => owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'clinical.decrypt', '{}', $2::timestamptz)`, [ex.accountId, iso]);
    await w('2020-03-09T23:59:59+02:00'); // the day before: not counted
    await w('2020-03-10T00:00:00+02:00'); // first instant of the day: counted
    await w('2020-03-10T23:59:59+02:00'); // last second of the day: counted
    await w('2020-03-11T00:00:00+02:00'); // the next day: not counted
    const row = (await guard.decryptMonitor({ at: new Date('2020-03-10T12:00:00+02:00') })).today.find((r) => r.staffRef === guard.staffRef(ex.accountId));
    expect(row).toMatchObject({ reads: 2 });
    expect((await guard.decryptMonitor({ at: new Date('2020-03-12T12:00:00+02:00') })).today.find((r) => r.staffRef === guard.staffRef(ex.accountId))).toBeUndefined();
  });

  it('a held expert can still claim a ticket: the hold stops reading, never the care path', async () => {
    const triage = await import('../../src/lib/server/triage');
    const ex = staff();
    await reads(ex.accountId, LIMIT);
    expect((await guard.beforeDecrypt(ex)).ok).toBe(false);
    const t = (await cl.query(`INSERT INTO clinical.crisis_tickets (source, status) VALUES ('help', 'broadcast') RETURNING id`)).rows[0].id;
    expect(await triage.claimResult(t, ex.accountId)).toBe('won');
  });

  // L372 (quality gate on L371): an admin page may import the guard only if EVERY handler it exports (load and each form
  // action) checks the admin role first, before any await. One guarded action beside an open load is not enough.
  function everyHandlerIsAdminFirst(src: string): boolean {
    const starts = [...src.matchAll(/export const load\b|export async function load\b|^\s+\w+: async\s*\(/gm)].map((m) => m.index ?? 0);
    if (!starts.length) return false;
    return starts.every((start, i) => {
      const body = src.slice(start, starts[i + 1] ?? src.length);
      const role = body.search(/requireStaff\(locals, \['admin'\]\s*[,)]/);
      const firstAwait = body.search(/\bawait\b/);
      return role > -1 && (firstAwait === -1 || role < firstAwait);
    });
  }

  it('the admin-page check rejects an open load, a late check and a wider role; accepts a fully guarded page (L372)', () => {
    const guarded = `export const load = async ({ locals }) => {
  requireStaff(locals, ['admin'], 'admin role');
  return { m: await decryptMonitor() };
};
export const actions = {
  release: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    await releaseHold(me, 'x', 'y');
  }
};`;
    const openLoad = `export const load = async () => ({ m: await decryptMonitor() });
export const actions = {
  release: async ({ locals }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
  }
};`;
    const lateCheck = `export const load = async ({ locals }) => {
  const m = await decryptMonitor();
  requireStaff(locals, ['admin'], 'admin role');
  return { m };
};`;
    const wider = `export const load = async ({ locals }) => {
  requireStaff(locals, ['admin', 'moderator'], 'staff');
  return { m: await decryptMonitor() };
};`;
    expect(everyHandlerIsAdminFirst(guarded)).toBe(true);
    expect(everyHandlerIsAdminFirst(openLoad)).toBe(false);
    expect(everyHandlerIsAdminFirst(lateCheck)).toBe(false);
    expect(everyHandlerIsAdminFirst(wider)).toBe(false);
  });

  it('the expert view refuses a held read before it decrypts; only staff pages import the guard (source check)', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const view = strip(fs.readFileSync('src/routes/expert/+page.server.ts', 'utf8'));
    const g = view.search(/const guard = await beforeDecrypt\(me, \{ ticketId, reason: why, claimed: true, opens: \(\) => !enc \|\| canOpen\('crisis\.ticket\.content', rows\[0\]\.id, enc\) \}\);[^\n]*\n[\s\S]*?if \(!guard\.ok && guard\.lockdown\) return fail\(403[^\n]*\n\s*if \(!guard\.ok\) \{[\s\S]*?return fail\(403/); // L368: the held branch hands the ticket back first, then refuses
    expect(g).toBeGreaterThan(-1);
    expect(g).toBeLessThan(view.indexOf("open('crisis.ticket.content', rows[0].id, enc)"));
    expect(view.match(/\b(canOpen|wouldOpen|openOrSay|openOrLost|mustOpen|open|decryptField)\(/g), 'the one the guard is handed, and the one after its yes').toEqual(['canOpen(', 'open(']);
    expect(view).not.toMatch(/auditEvent\([^)]*'clinical\.decrypt'/); // logged once, by the guard, before the answer
    const importers: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(ts|js|svelte)$/.test(e.name) && /decrypt-guard/.test(strip(fs.readFileSync(p, 'utf8')))) importers.push(p.replace(/\\/g, '/')); } };
    walk('src');
    // L371: a rule, not a fixed list, so a new ADMIN page (the admin home shows the monitor's counts) is allowed and
    // nothing else is: the guard is imported only by experts.ts (the verifier's reveal, L362), the expert view, and
    // admin pages that check the admin role on the server. Member pages, the help path and the crisis API never import it.
    const required = ['src/lib/server/experts.ts', 'src/routes/admin/decrypt/+page.server.ts', 'src/routes/expert/+page.server.ts'];
    for (const r of required) expect(importers, r).toContain(r);
    // M21: the messages page of the professional who holds the request. Same order: the claim, then the guard, then the read.
    const care = 'src/routes/expert/care/[id]/+page.server.ts';
    const c = strip(fs.readFileSync(care, 'utf8'));
    const at = ['async function read(', 'await careHeldBy(ticketId, me.accountId)', 'await beforeDecrypt(me, { ticketId, reason: why, claimed: true, thread: true, claimedSince: held.since, opens: thread.opens, replies: thread.replies })', 'if (!guard.ok) {', 'await readCareThread('].map((x) => c.indexOf(x));
    expect(at.every((x, i) => x > (i ? at[i - 1] : -1)), `the order in ${care}: ${at}`).toBe(true);
    expect(c.match(/readCareThread\(/g), 'one way to read, behind the guard').toHaveLength(1);
    expect(view, 'only the messages page may read again without counting').not.toMatch(/thread: true/);
    // Ask an expert (F59): one way for a professional to open a question. Same order: his question, then the guard, then the read.
    const ask = 'src/lib/server/ask-expert.ts';
    const q = strip(fs.readFileSync(ask, 'utf8')).match(/export async function openQuestion\([\s\S]*?\n\}/)?.[0] ?? '';
    const order = ['await his(input.id, input.expertId)', "{ kind: 'question', subject: input.id, opens: () => canOpen(Q, q.id, q.question_enc) }", 'if (!d.ok) return', ' open(Q'].map((x) => q.indexOf(x));
    expect(order.every((x, i) => x > (i ? order[i - 1] : -1)), `the order in ${ask}: ${order}`).toBe(true);
    for (const p of importers) {
      if (p === care || p === ask) continue;
      if (required.includes(p)) continue;
      expect(p, 'only admin page servers may import the guard').toMatch(/^src\/routes\/admin\/(.+\/)?\+page\.server\.ts$/);
      expect(everyHandlerIsAdminFirst(strip(fs.readFileSync(p, 'utf8'))), `${p}: every load and action must check the admin role before anything else`).toBe(true);
    }
  });
});
