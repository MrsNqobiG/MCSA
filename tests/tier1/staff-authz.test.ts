import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * M3.0 (Tier 1, written first) — a pending expert is not staff. The defect: sign-up with
 * role 'expert' produced a session that /expert and /review admitted on `role` alone, so an
 * unverified stranger could reach the Tier-1 claim view and the distress queue (CLAUDE.md §4:
 * "pending experts can reach no user content"). Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-authz SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('staff authorisation (M3.0)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let authz: typeof import('../../src/lib/server/authz');
  let owner: pg.Client;
  const handle = () => 'authz_' + randomBytes(4).toString('hex');
  const ALL = [true, true, true] as const;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    authz = await import('../../src/lib/server/authz');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });

  it('a freshly signed-up expert is pending: the session says so and every staff surface refuses', async () => {
    const res = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'expert', acks: [...ALL], consents: [true, true, false, false] });
    expect(res.ok).toBe(true);
    const s = await auth.getSession((res as { sessionId: string }).sessionId);
    expect(s).toMatchObject({ role: 'expert', expertStatus: 'pending' });
    expect(authz.isPendingExpert(s)).toBe(true);
    expect(authz.isStaff(s, ['expert'])).toBe(false);
    expect(authz.isStaff(s, ['moderator', 'expert', 'admin'])).toBe(false);
    expect(() => authz.requireStaff({ session: s }, ['expert'])).toThrow();
  });

  it('once a person verifies the account, the same session is staff; a member never is', async () => {
    const res = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'expert', acks: [...ALL], consents: [true, true, false, false] });
    const sid = (res as { sessionId: string }).sessionId;
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = (SELECT account_id FROM operational.sessions WHERE id = $1)`, [sid]);
    const s = await auth.getSession(sid);
    expect(s?.expertStatus).toBe('verified');
    expect(authz.isStaff(s, ['expert'])).toBe(true);
    expect(authz.isPendingExpert(s)).toBe(false);
    const m = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: [...ALL], consents: [true, true, false, false] });
    const ms = await auth.getSession((m as { sessionId: string }).sessionId);
    expect(ms).toMatchObject({ role: 'member', expertStatus: 'none' });
    expect(authz.isStaff(ms, ['expert', 'moderator', 'admin'])).toBe(false);
    expect(authz.isStaff(null, ['expert', 'moderator', 'admin'])).toBe(false);
  });
});
