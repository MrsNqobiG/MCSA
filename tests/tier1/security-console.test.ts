import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * S1–S4 on the real audit log (L358): the console reads metadata only (who as a keyed reference, what kind, when) and
 * turns a burst into a flag and a plain line. It never returns an account id, a reason or any meta.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 security-console SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('security console on the real audit log (Tier 1)', () => {
  let owner: pg.Pool;
  beforeAll(() => { owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }); });
  afterAll(async () => { await owner.end(); });

  it('a bulk read by one STAFF account becomes a flag and a plain line, with no id, reason or meta; a member is never watched', async () => {
    const { securityOverview, _forgetCache } = await import('../../src/lib/server/security/console');
    const { staffRef } = await import('../../src/lib/server/security/ref');
    const id = await import('../../src/lib/server/identity');
    const mk = async (role: string) => {
      const r = await id.signUp({ handle: 'SC_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
      if (!r.ok) throw new Error('signup failed');
      if (role !== 'member') await owner.query(`UPDATE operational.accounts SET role = $2, expert_status = 'verified' WHERE id = $1`, [r.accountId, role]);
      return r.accountId as string;
    };
    const actor = await mk('expert');
    const calm = await mk('expert');
    const member = await mk('member');
    for (let i = 0; i < 10; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'clinical.decrypt', '{}', now() - make_interval(secs => $2))`, [calm, 60 + i * 60]);
    for (let i = 0; i < 60; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'auth.signin', '{}', now() - make_interval(secs => $2))`, [member, 60 + i]);
    _forgetCache();
    for (let i = 0; i < 40; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'clinical.decrypt', $2, now() - make_interval(secs => $3))`, [actor, JSON.stringify({ ticketId: randomUUID(), reason: 'console-secret-reason' }), 60 + i]);
    const o = await securityOverview(Date.now() + 300_000); // the bucket holding the reads has closed
    const ref = staffRef(actor);
    expect(o.s1.some((f: { key: string; kind: string }) => f.key === ref && f.kind === 'decrypt')).toBe(true);
    expect(o.timeline.some((l: { what: string }) => l.what.startsWith(ref + ': '))).toBe(true);
    expect(o.s1.some((f: { key: string }) => f.key === staffRef(calm)), 'one read a minute is ordinary work').toBe(false);
    expect(JSON.stringify(o)).not.toContain(staffRef(member)); // a man's own sign-ins are never watched
    const text = JSON.stringify(o);
    expect(text).not.toContain(actor);
    expect(text).not.toContain('console-secret-reason');
    expect(o.s2Label).toBe('learned model, synthetic');
  });

  it('L395/L398: a flood of one kind by one account never pushes another account\'s events out; a replayed event counts at its ORIGINAL time', async () => {
    const { securityOverview } = await import('../../src/lib/server/security/console');
    const id = await import('../../src/lib/server/identity');
    const mk = async (role: string, status = 'verified') => {
      const r = await id.signUp({ handle: 'SF_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
      if (!r.ok) throw new Error('signup failed');
      await owner.query(`UPDATE operational.accounts SET role = $2, expert_status = $3 WHERE id = $1`, [r.accountId, role, role === 'expert' ? status : 'none']);
      return r.accountId as string;
    };
    const now = Date.now() + 600_000;
    const base = (await securityOverview(now, { maxRowsPerSource: 5 })).events;
    const quiet = await mk('expert');
    const flooder = await mk('admin');
    const pending = await mk('expert', 'pending');
    for (let i = 0; i < 3; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'clinical.decrypt', '{}', now() - make_interval(secs => $2))`, [quiet, 3000 + i]);
    for (let i = 0; i < 50; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'staff.area_refused', '{}', now() - make_interval(secs => $2))`, [flooder, 10 + i]);
    // L401 (gate): the flooder's OWN older events of another kind survive his flood (the cut is per kind AND account)
    for (let i = 0; i < 2; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'auth.signin', '{}', now() - make_interval(secs => $2))`, [flooder, 4000 + i]);
    // a never-verified pending expert's OTHER events are not watched (he is not staff)
    for (let i = 0; i < 4; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'clinical.decrypt', '{}', now() - make_interval(secs => $2))`, [pending, 10 + i]);
    // replayed now, but it happened 30 hours ago: outside the 25-hour window
    await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', $2)`, [quiet, JSON.stringify({ replayed: true, originalAt: new Date(Date.now() - 30 * 3600e3).toISOString() })]);
    const o = await securityOverview(now, { maxRowsPerSource: 5 });
    expect(o.truncated, 'the flood was cut, and the page says so').toBe(true);
    // quiet's 3 older reads survive the newer flood; the flooder keeps 5; the pending expert's reads are not watched; the 30-hour-old replay is out
    expect(o.events - base).toBe(3 + 5 + 2);
  });

  it('L398: staff for the console = moderator, admin, or an expert verified NOW or EVER (declined later, or resubmitted); never a never-verified pending expert or a member', async () => {
    const { staffAccountIds } = await import('../../src/lib/server/security/console');
    const id = await import('../../src/lib/server/identity');
    const mk = async () => { const r = await id.signUp({ handle: 'SV_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }); if (!r.ok) throw new Error('signup failed'); return r.accountId as string; };
    const [admin, verified, declinedLater, resubmitted, neverVerified, member] = [await mk(), await mk(), await mk(), await mk(), await mk(), await mk()];
    await owner.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = $1`, [admin]);
    for (const [a, st] of [[verified, 'verified'], [declinedLater, 'declined'], [resubmitted, 'pending'], [neverVerified, 'pending']] as const)
      await owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = $2 WHERE id = $1`, [a, st]);
    for (const a of [declinedLater, resubmitted])
      await owner.query(`INSERT INTO operational.verification_decisions (account_id, decided_by, decision, note) VALUES ($1, $2, 'verified', 'synthetic')`, [a, admin]);
    const got = new Set(await staffAccountIds([admin, verified, declinedLater, resubmitted, neverVerified, member]));
    expect([admin, verified, declinedLater, resubmitted, neverVerified, member].map((a) => got.has(a))).toEqual([true, true, true, true, false, false]);
    const all = new Set(await staffAccountIds());
    expect(all.has(resubmitted) && !all.has(neverVerified) && !all.has(member)).toBe(true);
  });

  it('L398/L401 (operator 30 Nov: "Yes, watch member attempts"): a MEMBER\'s burst of refused staff-page tries is flagged; an hourly count is its own line, not events', async () => {
    const { securityOverview } = await import('../../src/lib/server/security/console');
    const { staffRef } = await import('../../src/lib/server/security/ref');
    const id = await import('../../src/lib/server/identity');
    const r = await id.signUp({ handle: 'SM_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!r.ok) throw new Error('signup failed');
    const member = r.accountId as string;
    const now = Date.now() + 600_000;
    const base = (await securityOverview(now)).events;
    for (let i = 0; i < 6; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'staff.area_refused', '{}', now() - make_interval(secs => $2))`, [member, 60 + i]);
    await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'staff.area_refused_more', '{"count": 40}', now() - make_interval(secs => 30))`, [member]);
    const o = await securityOverview(now);
    expect(o.events - base, 'only the six timed tries are events').toBe(6);
    expect(o.s1.some((f: { key: string; kind: string }) => f.key === staffRef(member) && f.kind === 'staff_refused')).toBe(true);
    // L401 (gate): the count is its OWN line, never a burst on one instant
    expect(o.timeline.some((l: { what: string }) => l.what === `${staffRef(member)}: 40 more refused requests to staff pages in one hour, past its 30 (counted, not timed).`)).toBe(true);
    expect(JSON.stringify(o)).not.toContain(member);
  });

  it('L401: the shared "counted together" entry is never shown as one account; members\' single tries have one overall cut', async () => {
    const { securityOverview } = await import('../../src/lib/server/security/console');
    const id = await import('../../src/lib/server/identity');
    const now = Date.now() + 600_000;
    await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ('system:staff-refusals', 'staff.area_refused_more', '{"count": 777, "shared": true}', now() - make_interval(secs => 20))`);
    const o1 = await securityOverview(now);
    expect(o1.timeline.some((l: { what: string }) => l.what === '777 more refused requests to staff pages in one hour, from many accounts counted together (not one account).')).toBe(true);
    expect(JSON.stringify(o1), 'never keyed or named as an account').not.toContain('system:staff-refusals');
    const mk = async () => { const r = await id.signUp({ handle: 'SC_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }); if (!r.ok) throw new Error('signup failed'); return r.accountId as string; };
    for (let a = 0; a < 3; a++) { const m = await mk(); for (let i = 0; i < 4; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta, at) VALUES ($1, 'staff.area_refused', '{}', now() - make_interval(secs => $2))`, [m, 5 + i]); }
    const o2 = await securityOverview(now, { memberRefusalMax: 5 });
    expect(o2.truncated, 'past the overall cut, the page says so').toBe(true);
  });
});
