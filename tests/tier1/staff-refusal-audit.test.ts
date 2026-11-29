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

  it('a member refused on two admin routes: two linked entries that can be told apart, holding the route pattern and method only', async () => {
    const s = sess('member');
    const gate = gateMod.staffGate('/admin/decrypt', s, 'POST');
    expect(gate).toEqual({ status: 403, area: 'admin' });
    expect(await gateMod.recordRefusal(gate, s, 'POST', false, '/admin/decrypt')).toBe(true);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin/chain', s, 'GET'), s, 'GET', false, '/admin/chain')).toBe(true);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin/his-own-words', s, 'GET'), s, 'GET', false, null)).toBe(true);
    const got = await rows(s!.accountId);
    expect(got.map((r) => r.event_type)).toEqual(['staff.area_refused', 'staff.area_refused', 'staff.area_refused']);
    expect(got.map((r) => r.meta)).toEqual([{ route: '/admin/decrypt', method: 'POST' }, { route: '/admin/chain', method: 'GET' }, { route: 'unmatched', method: 'GET' }]);
    for (const r of got) { expect(r.hash, 'linked into the chain').toBeTruthy(); expect(r.prev_hash).toBeTruthy(); }
  });

  it('the same refused request again within ten minutes writes nothing; a write after a read, or after the window, writes again', async () => {
    const s = sess('moderator');
    const t0 = Date.now();
    const g = gateMod.staffGate('/admin', s, 'GET');
    expect(await gateMod.recordRefusal(g, s, 'GET', false, '/admin/security', t0)).toBe(true);
    expect(await gateMod.recordRefusal(g, s, 'GET', false, '/admin/security', t0 + 60_000)).toBe(false);
    expect(await gateMod.recordRefusal(g, s, 'POST', false, '/admin/security', t0 + 60_000)).toBe(true);
    expect(await gateMod.recordRefusal(g, s, 'GET', false, '/admin/security', t0 + 600_001)).toBe(true);
    expect((await rows(s!.accountId)).map((r) => r.meta.method)).toEqual(['GET', 'POST', 'GET']);
  });

  it('nothing is written for a signed-out attempt, a redirect (the E3 wall, enrolment), or a failed sign-in check', async () => {
    const before = Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'staff.area_refused'`)).rows[0].count);
    const pendingExpert = sess('expert', { expertStatus: 'pending' });
    const noMfa = sess('admin', { mfaEnrolled: false });
    const member = sess('member');
    expect(await gateMod.recordRefusal(gateMod.staffGate('/expert', null, 'GET'), null, 'GET', false, '/expert')).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/expert', pendingExpert, 'GET'), pendingExpert, 'GET', false, '/expert')).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin', noMfa, 'GET'), noMfa, 'GET', false, '/admin')).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin', member, 'GET'), member, 'GET', true, '/admin')).toBe(false);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/help', member, 'GET'), member, 'GET', false, '/help')).toBe(false);
    const after = Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'staff.area_refused'`)).rows[0].count);
    expect(after).toBe(before);
  });
});
