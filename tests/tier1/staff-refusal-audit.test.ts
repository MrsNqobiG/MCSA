import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L377/L378 (operator, 26 Nov: "Yes, audit event ... when, which route, and a staff or pseudonymous reference only. No
 * content."; 29 Nov via the supervisor: log EVERY refused attempt). A signed-in account refused at a staff area leaves an
 * entry in the hash-chained audit log for each refused request: who (account id), SvelteKit's route pattern (or
 * "/<area>/(unmatched)" for a path no route answers) and the method; no role, no path, no content. Signed-out attempts,
 * redirects and a failed sign-in check leave none. Real database: each entry is read back with the audit role, and each
 * is linked to the row before it in the chain. Its s23 export shows him the route and method of his own entries.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 staff-refusal-audit SKIPPED: database not configured. Not closable on a skip.');

type S = App.Locals['session'];

describe.skipIf(!HAVE_DB)('a refused staff attempt is an audit event (Tier 1)', () => {
  let gateMod: typeof import('../../src/lib/server/staff-gate');
  let au: pg.Pool;
  const sess = (role: string, extra: Record<string, unknown> = {}): S => ({ accountId: randomUUID(), role, expertStatus: 'none', mfaEnrolled: true, ...extra }) as unknown as S;
  const rows = async (actor: string) => (await au.query(`SELECT event_type, meta, prev_hash, hash, chain_seq FROM audit.log WHERE actor = $1 ORDER BY id`, [actor])).rows;
  /** each row's prev_hash is the hash of the row just before it in the chain (by chain_seq), not merely present */
  const linked = async (r: { prev_hash: Buffer; chain_seq: string }) => {
    // the first row of a fresh log has no row before it: its prev_hash is the chain's genesis value (0002_audit_chain.sql)
    if (Number(r.chain_seq) === 1) return Buffer.compare(Buffer.from([0]), r.prev_hash) === 0;
    const prev = (await au.query(`SELECT hash FROM audit.log WHERE chain_seq = $1`, [Number(r.chain_seq) - 1])).rows[0];
    return Boolean(prev) && Buffer.compare(prev.hash, r.prev_hash) === 0;
  };

  beforeAll(async () => {
    gateMod = await import('../../src/lib/server/staff-gate');
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await au.end(); };
  });

  it('a member refused on two admin routes and an unbuilt one: three entries that can be told apart, each linked into the chain', async () => {
    const s = sess('member');
    const gate = gateMod.staffGate('/admin/decrypt', s, 'POST');
    expect(gate).toEqual({ status: 403, area: 'admin' });
    expect(await gateMod.recordRefusal(gate, s, 'POST', false, '/admin/decrypt')).toBe(true);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin/chain', s, 'GET'), s, 'GET', false, '/admin/chain')).toBe(true);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin/his-own-words', s, 'GET'), s, 'GET', false, null)).toBe(true);
    const got = await rows(s!.accountId);
    expect(got.map((r) => r.event_type)).toEqual(['staff.area_refused', 'staff.area_refused', 'staff.area_refused']);
    expect(got.map((r) => r.meta)).toEqual([{ route: '/admin/decrypt', method: 'POST' }, { route: '/admin/chain', method: 'GET' }, { route: '/admin/(unmatched)', method: 'GET' }]);
    for (const r of got) expect(await linked(r), 'linked to the row before it').toBe(true);
  });

  it('every refused request is written, the same one again included (operator 29 Nov: log every refused attempt)', async () => {
    const s = sess('moderator');
    const g = gateMod.staffGate('/admin', s, 'GET');
    for (let i = 0; i < 3; i++) expect(await gateMod.recordRefusal(g, s, 'GET', false, '/admin/security')).toBe(true);
    expect(await gateMod.recordRefusal(gateMod.staffGate('/review/x', s, 'GET'), s, 'GET', false, null)).toBe(false); // a moderator may use /review: the gate lets him through, nothing to write
    expect((await rows(s!.accountId)).map((r) => `${r.meta.method} ${r.meta.route}`)).toEqual(['GET /admin/security', 'GET /admin/security', 'GET /admin/security']);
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
  it('his s23 export shows the route and method of his own refused attempts, and only his', async () => {
    const id = await import('../../src/lib/server/identity');
    const rights = await import('../../src/lib/server/rights');
    const { randomBytes } = await import('node:crypto');
    const res = await id.signUp({ handle: 'RF_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const me = { accountId: res.accountId, role: 'member', expertStatus: 'none', mfaEnrolled: false } as unknown as S;
    expect(await gateMod.recordRefusal(gateMod.staffGate('/admin/decrypt', me, 'POST'), me, 'POST', false, '/admin/decrypt')).toBe(true);
    const out = await rights.exportData(res.accountId) as unknown as { accessLog: { event_type: string; route: string | null; method: string | null; by_you: boolean }[] };
    const mine = out.accessLog.filter((r) => r.event_type === 'staff.area_refused');
    expect(mine).toHaveLength(1);
    expect([mine[0].route, mine[0].method, mine[0].by_you]).toEqual(['/admin/decrypt', 'POST', true]);
    for (const r of out.accessLog.filter((x) => x.event_type !== 'staff.area_refused')) expect([r.route, r.method]).toEqual([null, null]);
  });
  it('L402 gate 8 (#27; operator 29 Nov "de-dup in the VIEW, not the log"): his export groups his refused attempts by route, method and day, with a count; the log keeps every one', async () => {
    const id = await import('../../src/lib/server/identity');
    const rights = await import('../../src/lib/server/rights');
    const { randomBytes } = await import('node:crypto');
    const res = await id.signUp({ handle: 'RG_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const me = { accountId: res.accountId, role: 'member', expertStatus: 'none', mfaEnrolled: false } as unknown as S;
    for (let i = 0; i < 40; i++) await gateMod.recordRefusal(gateMod.staffGate('/admin', me, 'GET'), me, 'GET', false, '/admin');
    await gateMod.recordRefusal(gateMod.staffGate('/expert', me, 'GET'), me, 'GET', false, '/expert');
    const logged = Number((await au.query(`SELECT count(*) FROM audit.log WHERE actor = $1 AND event_type = 'staff.area_refused'`, [res.accountId])).rows[0].count);
    expect(logged, 'every attempt is in the log').toBe(41);
    const out = await rights.exportData(res.accountId) as unknown as { accessLog: { event_type: string; route: string | null; method: string | null; by_you: boolean; times: number }[] };
    const mine = out.accessLog.filter((r) => r.event_type === 'staff.area_refused');
    expect(mine.reduce((n, r) => n + r.times, 0), 'nothing cut: the counts add up to every attempt').toBe(41);
    expect(mine.length, 'grouped by route, method and day (a run that crosses midnight makes one more row)').toBeLessThanOrEqual(3);
    expect(mine.find((r) => r.route === '/expert')).toMatchObject({ method: 'GET', by_you: true, times: 1 });
    for (const r of out.accessLog.filter((x) => x.event_type !== 'staff.area_refused')) expect(r.times).toBe(1);
  });
});
