import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L377 (operator, 26 Nov: "Yes, audit event"): a signed-in account refused at a staff area leaves one entry in the
 * hash-chained audit log: who (account id), which area, the method, his role; no path, no content. One entry per
 * account and area in ten minutes. Signed-out attempts, redirects and a failed sign-in check leave none. Real database:
 * the entry is read back with the audit role, and it is linked into the chain. Written before recordRefusal existed.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 staff-refusal-audit SKIPPED: database not configured. Not closable on a skip.');

type S = App.Locals['session'];

describe.skipIf(!HAVE_DB)('a refused staff attempt is an audit event (Tier 1)', () => {
  let gateMod: typeof import('../../src/lib/server/staff-gate');
  let au: pg.Pool;
  const sess = (role: string, extra: Record<string, unknown> = {}): S => ({ accountId: randomUUID(), role, expertStatus: 'none', mfaEnrolled: true, ...extra }) as unknown as S;
  const rows = async (actor: string) => (await au.query(`SELECT event_type, meta, prev_hash, hash FROM audit.log WHERE actor = $1 ORDER BY id`, [actor])).rows;

  beforeAll(async () => {
    gateMod = await import('../../src/lib/server/staff-gate');
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await au.end(); };
  });

  it('a member refused at /expert: exactly one linked entry with the area, method and role, and nothing else', async () => {
    const s = sess('member');
    const gate = gateMod.staffGate('/expert/anything?q=his-own-words', s, 'POST');
    expect(gate).toEqual({ status: 403, area: 'expert' });
    expect(await gateMod.recordRefusal(gate, s, 'POST', false)).toBe(true);
    const got = await rows(s!.accountId);
    expect(got).toHaveLength(1);
    expect(got[0].event_type).toBe('staff.area_refused');
    expect(got[0].meta).toEqual({ area: 'expert', method: 'POST', role: 'member', expertStatus: 'none' });
    expect(JSON.stringify(got[0])).not.toContain('his-own-words');
    expect(got[0].hash, 'linked into the chain').toBeTruthy();
    expect(got[0].prev_hash).toBeTruthy();
  });

  it('a second refusal in the same ten minutes writes nothing; another area, or after the window, writes again', async () => {
    const s = sess('moderator');
    const t0 = Date.now();
    const g = (p: string) => gateMod.staffGate(p, s, 'GET');
    expect(await gateMod.recordRefusal(g('/admin'), s, 'GET', false, t0)).toBe(true);
    expect(await gateMod.recordRefusal(g('/admin/security'), s, 'GET', false, t0 + 60_000)).toBe(false);
    expect(await gateMod.recordRefusal(g('/expert'), s, 'GET', false, t0 + 60_000)).toBe(true);
    expect(await gateMod.recordRefusal(g('/admin'), s, 'GET', false, t0 + 600_001)).toBe(true);
    expect((await rows(s!.accountId)).map((r) => r.meta.area)).toEqual(['admin', 'expert', 'admin']);
  });

  it('nothing is written for a signed-out attempt, a redirect (the E3 wall, enrolment), or a failed sign-in check', async () => {
    const before = Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'staff.area_refused'`)).rows[0].count);
    const pendingExpert = sess('expert', { expertStatus: 'pending' });
    const noMfa = sess('admin', { mfaEnrolled: false });
    const member = sess('member');
    expect(await gateMod.recordRefusal(gateMod.staffGate('/expert', null, 'GET'), null, 'GET', false)).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/expert', pendingExpert, 'GET'), pendingExpert, 'GET', false)).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin', noMfa, 'GET'), noMfa, 'GET', false)).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin', member, 'GET'), member, 'GET', true)).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/help', member, 'GET'), member, 'GET', false)).toBe(false);
    const after = Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'staff.area_refused'`)).rows[0].count);
    expect(after).toBe(before);
  });
});
