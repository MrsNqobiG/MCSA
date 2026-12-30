import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import monitorCfg from '../../config/monitor.v0.json';
import { onlyOnTestDb } from '../helpers/test-db';

/**
 * S5 (Amendment 01 §4b, approved 10 Nov; Data Self-Defence D6; L358): automatic response by FIXED RULES, not AI.
 * Past the overall read ceiling (decrypt_volume.hardCeiling in the window, across all staff), or when an admin says
 * so, the app stops releasing help-request words to every staff account: a LOCKDOWN. Two different admins, each with
 * a typed reason, unlock it. The help path is never touched: the help card, "I'm not safe" and claiming still work
 * during a lockdown (Tier-1 here for the server parts; the browser parts in tests/e2e/lockdown.spec.ts).
 * Never: an automatic "destroy everything" (DSD "never build"). Written before the implementation. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
onlyOnTestDb(HAVE_DB, 'lockdown'); // it locks the whole database
if (!HAVE_DB) console.error('TIER-1 lockdown SKIPPED: database not configured. Not closable on a skip.');
const dv = (monitorCfg as any).detectors.decrypt_volume;

describe.skipIf(!HAVE_DB)('S5 lockdown by fixed rules, two admins to unlock (Tier 1)', () => {
  let lock: typeof import('../../src/lib/server/security/lockdown');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let op: pg.Pool, cl: pg.Pool, owner: pg.Pool;
  const admin = () => ({ accountId: randomUUID(), role: 'admin' });
  // ends any open lockdown the way the database allows: two (synthetic) votes, then the end time
  const endAll = async () => { await owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`); };
  // the shared test database already holds earlier tests' reads in the window, so the overall ceiling is measured from
  // the count now: "past the ceiling" means hardCeiling MORE reads than there are at the start of each test
  const overallNow = async () => (await owner.query(`SELECT count(DISTINCT coalesce(meta->>'ticketId', id::text))::int n FROM audit.log WHERE event_type = 'clinical.decrypt' AND at > greatest(now() - make_interval(secs => $1), coalesce((SELECT max(ended_at) FROM operational.lockdowns), '-infinity'::timestamptz))`, [dv.windowSeconds])).rows[0].n as number; // as the guard counts (L368: distinct help requests): since the last unlock

  beforeAll(async () => {
    lock = await import('../../src/lib/server/security/lockdown');
    guard = await import('../../src/lib/server/decrypt-guard');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    lock._setAdminCountForTests(2); // L368: the rule needs two admins able to vote; the shared test database's count is not this file's
    await endAll();
  });
  afterAll(async () => { await endAll(); lock._setAdminCountForTests(null); guard._setOverallCeilingForTests(null); await Promise.all([op.end(), cl.end(), owner.end()]); });
  beforeEach(async () => { await endAll(); guard._resetForTests(); guard._setOverallCeilingForTests((await overallNow()) + dv.hardCeiling); });

  it('past the overall ceiling, the fixed rule locks down: every staff read is refused, not just the reader', async () => {
    // many different staff accounts, each under its own rate, together past the overall ceiling
    for (let i = 0; i < dv.hardCeiling; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', '{}')`, [randomUUID()]);
    const someone = { accountId: randomUUID(), role: 'expert' };
    expect(await guard.beforeDecrypt(someone)).toMatchObject({ ok: false, lockdown: true });
    const active = await lock.activeLockdown();
    expect(active).toMatchObject({ trigger: 'decrypt_volume' });
    expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).toMatchObject({ ok: false, lockdown: true });
  });

  it('an admin can lock down at once, with a reason; two DIFFERENT admins with reasons unlock it', async () => {
    const a = admin(), b = admin();
    await expect(lock.startLockdown(a, '  ')).rejects.toThrow(/reason/);
    await expect(lock.startLockdown({ accountId: randomUUID(), role: 'moderator' }, 'x')).rejects.toThrow(/admin/);
    const id = await lock.startLockdown(a, 'synthetic drill');
    expect((await lock.activeLockdown())?.id).toBe(id);
    expect(await lock.unlockVote(a, id, 'reviewed (synthetic)')).toEqual({ ok: true, ended: false, votes: 1 });
    expect(await lock.unlockVote(a, id, 'again')).toEqual({ ok: false, reason: 'already_voted' });
    expect(await lock.unlockVote(b, id, '')).toEqual({ ok: false, reason: 'reason_required' });
    expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).toMatchObject({ ok: false, lockdown: true }); // one vote is not enough
    expect(await lock.unlockVote(b, id, 'reviewed too (synthetic)')).toEqual({ ok: true, ended: true, votes: 2 });
    expect(await lock.activeLockdown()).toBeNull();
    expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).toEqual({ ok: true });
  });

  it('with no override, the rule uses the configured overall ceiling: one under it is no lockdown, at it is', async () => {
    guard._setOverallCeilingForTests(null);
    const au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    try {
      // the shared database may already be past the configured ceiling; either way the lockdown it starts names that ceiling
      for (let i = 0; i < dv.hardCeiling; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', '{}')`, [randomUUID()]);
      expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).toMatchObject({ ok: false, lockdown: true });
      const started = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'lockdown.started' ORDER BY chain_seq DESC LIMIT 1`)).rows[0];
      expect(started.meta.ceiling).toBe(dv.hardCeiling);
    } finally {
      await au.end();
    }
    // the boundary, with the ceiling moved to five more than now: four more reads (and the guard logs each it allows)
    await endAll();
    guard._resetForTests();
    guard._setOverallCeilingForTests((await overallNow()) + 5);
    for (let i = 0; i < 4; i++) expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).toEqual({ ok: true });
    expect(await lock.activeLockdown()).toBeNull(); // ceiling minus one: no lockdown
    expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).toEqual({ ok: true }); // this read makes it the ceiling
    expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).toMatchObject({ ok: false, lockdown: true }); // at the ceiling
  });

  it('unlock refuses a non-admin, an ended lockdown and a made-up id; the starter counts once; the log has every step', async () => {
    const a = admin(), b = admin(), c = admin();
    const id = await lock.startLockdown(a, 'synthetic');
    expect(await lock.startLockdown(b, 'again')).toBe(id); // one at a time: the same lockdown, no second start
    expect(await lock.unlockVote({ accountId: randomUUID(), role: 'moderator' }, id, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await lock.unlockVote({ accountId: randomUUID(), role: 'expert' }, id, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await lock.unlockVote(a, 'not-an-id', 'x')).toEqual({ ok: false, reason: 'not_found' });
    const both = await Promise.all([lock.unlockVote(a, id, 'one'), lock.unlockVote(a, id, 'one again')]);
    expect(both.filter((r) => r.ok)).toHaveLength(1); // the starter, voting twice at once, counts once
    expect(await lock.unlockVote(b, id, 'two')).toEqual({ ok: true, ended: true, votes: 2 });
    expect(await lock.unlockVote(c, id, 'late')).toEqual({ ok: false, reason: 'not_found' });
    const au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    try {
      const ev = (await au.query(`SELECT event_type FROM audit.log WHERE meta->>'lockdownId' = $1 ORDER BY chain_seq`, [id])).rows.map((r) => r.event_type);
      expect(ev).toEqual(['lockdown.started', 'lockdown.unlock_vote', 'lockdown.ended']);
    } finally {
      await au.end();
    }
  });

  it('break-glass: during a lockdown an expert reads HIS claimed ticket once, logged; a second read of it, or any unclaimed read, is refused', async () => {
    const id = await lock.startLockdown(admin(), 'synthetic');
    const ex = { accountId: randomUUID(), role: 'expert' };
    const ticketId = randomUUID(), opens = vi.fn(() => false);
    expect(await guard.beforeDecrypt(ex, { ticketId, reason: 'first contact (synthetic)', opens })).toMatchObject({ ok: false, lockdown: true }); // not said to be claimed
    expect(opens, 'refused: nothing is opened').not.toHaveBeenCalled();
    expect(await guard.beforeDecrypt(ex, { ticketId, reason: 'x', claimed: true, opens }), 'L942: words that do not open do not use up his one read; what else is there waits for it').toMatchObject({ ok: false, lost: true, once: true });
    expect(await guard.beforeDecrypt(ex, { ticketId, reason: 'x', claimed: true, thread: true, claimedSince: new Date(0), opens }), 'his from before the lockdown: he may read it again anyway').toMatchObject({ lost: true, once: false });
    const shown = randomUUID(); expect(await guard.beforeDecrypt(ex, { ticketId: shown, reason: 'x', claimed: true, thread: true, claimedSince: new Date(0), opens, replies: () => 3 }), 'the team\'s own replies are shown').toMatchObject({ lost: true, once: false });
    const later = { ticketId: randomUUID(), reason: 'x', claimed: true, thread: true, claimedSince: new Date(Date.now() + 60_000), opens, replies: () => 3 }; expect(await guard.beforeDecrypt(ex, later), 'claimed later: nothing is shown, and his one read is still there').toMatchObject({ lost: true, once: true });
    const db = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    try {
      const log = (await db.query(`SELECT event_type AS e, meta FROM audit.log WHERE actor = $1 ORDER BY chain_seq`, [ex.accountId])).rows;
      expect(log.slice(-3).map((r) => [r.e, r.meta.breakGlass ?? false, r.meta.lockdownId, r.meta.repliesShown ?? 0]), 'on record as read during this lockdown').toEqual([['clinical.replies_read', true, id, 3], ['lockdown.break_glass', false, id, 0], ['clinical.not_opened', false, id, 0]]);
      expect(log.filter((r) => r.e === 'clinical.not_opened' && r.meta.lockdownId !== id)).toEqual([]);
    } finally { await db.end(); }
    expect(await guard.beforeDecrypt(ex, { ticketId, reason: 'first contact (synthetic)', claimed: true })).toEqual({ ok: true, breakGlass: true });
    expect(await guard.beforeDecrypt(ex, { ticketId, reason: 'again (synthetic)', claimed: true })).toMatchObject({ ok: false, lockdown: true });
    expect(await guard.beforeDecrypt(ex, { ticketId: randomUUID(), reason: 'another claimed one (synthetic)', claimed: true })).toEqual({ ok: true, breakGlass: true });
    const au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    try {
      const reads = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'clinical.decrypt' ORDER BY chain_seq`, [ex.accountId])).rows.map((r) => r.meta);
      expect(reads).toHaveLength(2);
      for (const m of reads) expect(m).toMatchObject({ breakGlass: true, lockdownId: id });
      expect((await au.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'lockdown.break_glass'`, [ex.accountId])).rows[0].n).toBe(3);
    } finally {
      await au.end();
    }
  });

  it('after two admins unlock, earlier reads never count again: the next read does not lock it down again', async () => {
    guard._setOverallCeilingForTests((await overallNow()) + dv.hardCeiling);
    for (let i = 0; i < dv.hardCeiling; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', '{}')`, [randomUUID()]);
    expect((await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).ok).toBe(false);
    const l = (await lock.activeLockdown())!;
    await lock.unlockVote(admin(), l.id, 'one');
    await lock.unlockVote(admin(), l.id, 'two');
    expect(await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).toEqual({ ok: true });
    expect(await lock.activeLockdown()).toBeNull();
  });

  it('a lockdown started by the fixed rule is ended the same way: two admins', async () => {
    for (let i = 0; i < dv.hardCeiling; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', '{}')`, [randomUUID()]);
    expect((await guard.beforeDecrypt({ accountId: randomUUID(), role: 'expert' })).ok).toBe(false);
    const l = await lock.activeLockdown();
    expect(l).toMatchObject({ trigger: 'decrypt_volume', byAdmin: false });
    expect((await lock.unlockVote(admin(), l!.id, 'one')).ok).toBe(true);
    expect(await lock.unlockVote(admin(), l!.id, 'two')).toMatchObject({ ok: true, ended: true });
  });

  it('the database keeps it honest: one lockdown at a time, no deleted lockdown or vote, one vote per admin, no edited reason', async () => {
    const id = await lock.startLockdown(admin(), 'synthetic');
    await expect(op.query(`INSERT INTO operational.lockdowns (trigger, started_by, reason) VALUES ('admin', $1, 'x')`, [randomUUID()])).rejects.toThrow(/lockdowns_one_active/);
    await expect(op.query(`UPDATE operational.lockdowns SET reason = 'rewritten' WHERE id = $1`, [id])).rejects.toThrow(/permission/);
    // two people, in the database too: no code path can end it with one vote (or none), even the owner
    await expect(owner.query(`UPDATE operational.lockdowns SET ended_at = now() WHERE id = $1`, [id])).rejects.toThrow(/two different admins/);
    await expect(op.query(`DELETE FROM operational.lockdowns WHERE id = $1`, [id])).rejects.toThrow(/permission/);
    const a = admin();
    await lock.unlockVote(a, id, 'one');
    await expect(op.query(`DELETE FROM operational.lockdown_unlocks WHERE lockdown_id = $1`, [id])).rejects.toThrow(/permission/);
    await expect(op.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) VALUES ($1, $2, 'dup')`, [id, a.accountId])).rejects.toThrow();
  });

  // Tier-1 shows only that the triage functions never consult the lockdown; the help card, /api/crisis/tickets and the
  // claim page during a lockdown are proven in the browser (tests/e2e/lockdown.spec.ts).
  it('triage functions are unaffected by an active lockdown: a help request is created and claimed', async () => {
    await lock.startLockdown(admin(), 'synthetic');
    const triage = await import('../../src/lib/server/triage');
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' }); // "I'm not safe", as /api/crisis/tickets raises it
    expect(t.ticketId).toMatch(/^[0-9a-f-]{36}$/);
    expect(await triage.claimResult(t.ticketId, randomUUID())).toBe('won');
  });

  it.todo('open care threads still work during a lockdown — care threads are not built yet (worklist A2-P1-11)');

  it('nothing on the help path imports the lockdown; nothing automatic ever deletes data (source check)', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const importers: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(ts|js|svelte)$/.test(e.name) && /security\/lockdown/.test(strip(fs.readFileSync(p, 'utf8')))) importers.push(p.replace(/\\/g, '/')); } };
    walk('src');
    expect(importers.sort()).toEqual(['src/lib/server/decrypt-guard.ts', 'src/routes/admin/security/+page.server.ts']);
    expect(strip(fs.readFileSync('src/lib/server/security/lockdown.ts', 'utf8'))).not.toMatch(/\b(DELETE|DROP|TRUNCATE)\b/i);
  });
});
