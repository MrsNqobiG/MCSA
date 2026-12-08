import { describe, it, expect, beforeAll } from 'vitest';
import { randomUUID } from 'node:crypto';

/**
 * L434 — the staff summary for the in-phone staff shells. Written first, real database. Counts and states only; each
 * block only for a role that may see it; no counts without the second factor; a pending expert sees only his status;
 * anyone else gets nothing.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 staff-summary SKIPPED: database not configured. Not closable on a skip.');

type Role = 'member' | 'expert' | 'moderator' | 'admin';
const session = (role: Role, o: { expertStatus?: 'none' | 'pending' | 'verified' | 'declined'; mfa?: boolean } = {}) => ({
  id: randomUUID(), accountId: randomUUID(), handle: 'S_' + randomUUID().slice(0, 8), role,
  expertStatus: o.expertStatus ?? (role === 'expert' ? 'verified' : 'none'), mfaEnrolled: o.mfa ?? true
});
/** every leaf of the summary must be a number, a boolean, null, or one of the fixed role/status words */
const onlyCounts = (v: unknown): boolean => {
  if (v === null || typeof v === 'number' || typeof v === 'boolean') return true;
  if (typeof v === 'string') return ['member', 'expert', 'moderator', 'admin', 'none', 'pending', 'verified', 'declined'].includes(v);
  if (typeof v === 'object') return Object.values(v as object).every(onlyCounts);
  return false;
};

describe.skipIf(!HAVE_DB)('staff summary (counts only, role-gated)', () => {
  let sum: typeof import('../../src/lib/server/staff-summary');
  beforeAll(async () => { sum = await import('../../src/lib/server/staff-summary'); });

  it('a member gets nothing (the endpoint answers 403)', async () => {
    expect(await sum.staffSummary(session('member') as never)).toBeNull();
  });

  it('a pending expert sees only his own status, no queue counts', async () => {
    const r = await sum.staffSummary(session('expert', { expertStatus: 'pending' }) as never);
    expect(r?.expert).toEqual({ status: 'pending', onCall: null, tier1Open: null, mineClaimed: null, bookingsToday: null });
    expect(r?.verify ?? r?.review ?? r?.moderate).toBeUndefined();
  });

  it('staff without the second factor get no counts at all', async () => {
    const r = await sum.staffSummary(session('admin', { mfa: false }) as never);
    expect(r).toEqual({ role: 'admin', mfaEnrolled: false });
  });

  it('a verified expert gets his expert block and the review count, never verify or moderation', async () => {
    const r = await sum.staffSummary(session('expert') as never);
    expect(r?.expert?.status).toBe('verified');
    for (const k of ['tier1Open', 'mineClaimed', 'bookingsToday'] as const) expect(typeof r?.expert?.[k]).toBe('number');
    expect(typeof r?.review?.open).toBe('number');
    expect(r?.verify).toBeUndefined();
    expect(r?.moderate).toBeUndefined();
    expect(onlyCounts(r)).toBe(true);
  });

  it('a moderator gets verify, review and moderation counts, never the expert block', async () => {
    const r = await sum.staffSummary(session('moderator') as never);
    expect(typeof r?.verify?.pending).toBe('number');
    expect(typeof r?.review?.open).toBe('number');
    for (const k of ['reports', 'rallies', 'words'] as const) expect(typeof r?.moderate?.[k]).toBe('number');
    expect(r?.expert).toBeUndefined();
    // U10: D1 rooms carry a room's id, its public name and a fixed state word, and otherwise counts only
    const rooms = r?.moderate?.rooms ?? [];
    expect(rooms.length).toBeGreaterThan(0);
    for (const room of rooms) {
      expect(Object.keys(room).sort()).toEqual(['changePct', 'days', 'id', 'lastDecisionDays', 'lastWeek', 'name', 'openReports', 'state', 'suppressed', 'thisWeek']);
      expect(['Needs a visit', 'Busy', 'Quiet', 'Steady']).toContain(room.state);
      const { id: _i, name: _n, state: _s, ...counts } = room;
      expect(onlyCounts(counts)).toBe(true);
    }
    expect(onlyCounts({ ...r, moderate: { ...r?.moderate, rooms: [] } })).toBe(true);
  });

  it('an admin gets the same blocks as a moderator, counts only', async () => {
    const r = await sum.staffSummary(session('admin') as never);
    expect(r?.verify && r?.review && r?.moderate).toBeTruthy();
    expect(r?.expert).toBeUndefined();
    expect(Array.isArray(r?.moderate?.rooms)).toBe(true); // U10: D1, checked leaf by leaf in the moderator case
    expect(onlyCounts({ ...r, moderate: { ...r?.moderate, rooms: [] } })).toBe(true);
  });
});
