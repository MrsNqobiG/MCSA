import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** X-12 (L1156): who is signed out for not using it, after how long, and who never is. Real database, synthetic accounts. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 staff-idle SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('the staff idle limit (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), idle: typeof import('../../src/lib/server/staff-idle');
  let bookings: typeof import('../../src/lib/server/bookings'), mine: typeof import('../../src/lib/server/my-sessions'), owner: pg.Pool;
  beforeAll(async () => {
    [id, auth, idle, bookings, mine] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/auth'), import('../../src/lib/server/staff-idle'), import('../../src/lib/server/bookings'), import('../../src/lib/server/my-sessions')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
    return async () => { await owner.end(); };
  });
  const make = async (role: 'member' | 'moderator' | 'admin' | 'expert', status = 'none') => {
    const r = await id.signUp({ handle: 'I_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    await owner.query('UPDATE operational.accounts SET role = $2, expert_status = $3 WHERE id = $1', [r.accountId, role, status]);
    return { a: r.accountId, s: await auth.createSession(r.accountId) };
  };
  const quiet = (s: string, minutes: number) => owner.query('UPDATE operational.sessions SET seen_at = now() - make_interval(secs => $2) WHERE id = $1', [s, minutes * 60]);
  const alive = async (s: string) => (await auth.getSession(s)) !== null;

  it('15 minutes for a professional and an admin, an hour for a moderator, never for a member or somebody not verified yet', async () => {
    for (const [role, status, mins] of [['expert', 'verified', 15], ['admin', 'none', 15], ['moderator', 'none', 60]] as const) {
      const w = await make(role, status);
      await quiet(w.s, mins - 0.2); expect(await alive(w.s), role).toBe(true);
      await quiet(w.s, mins + 0.1); expect(await alive(w.s), role).toBe(false);
      expect((await auth.readSession(w.s)).ended, role).toBe(true); // so the page can say why
      expect(await mine.mySessions(w.a, 'other'), role).toHaveLength(1); // the sign-up's own; the idle one is not listed as signed in
    }
    for (const [role, status] of [['member', 'none'], ['expert', 'pending']] as const) { const w = await make(role, status); await quiet(w.s, 11 * 60); expect(await alive(w.s), role).toBe(true); }
  });

  it('a professional on call stays signed in, up to the 12 hours; coming off call starts the 15 minutes again', async () => {
    const w = await make('expert', 'verified'); await bookings.setOnCall(w.a, true);
    await quiet(w.s, 11 * 60); const r = await auth.readSession(w.s); expect(r.session).not.toBeNull(); expect(idle.secondsLeft(r.idle!)).toBeNull();
    await idle.seen(w.s, r.idle!, 'POST', '/expert'); await bookings.setOnCall(w.a, false); // his press on the switch counts as use
    expect(await alive(w.s)).toBe(true); await quiet(w.s, 16); expect(await alive(w.s)).toBe(false);
    await bookings.setOnCall(w.a, true); expect((await auth.readSession(w.s)).ended).toBe(false); expect(await alive(w.s)).toBe(false); // going on call somewhere else never brings it back
    const late = await make('expert', 'verified'); await bookings.setOnCall(late.a, true); await owner.query(`UPDATE operational.sessions SET expires_at = now() - interval '1 second' WHERE id = $1`, [late.s]);
    expect(await alive(late.s)).toBe(false);
  });

  it('reading a sign-in is not using it, and neither is what an open page does by itself', async () => {
    const w = await make('moderator'); await quiet(w.s, 50);
    const at = async () => Number((await owner.query('SELECT extract(epoch FROM now() - seen_at) AS q FROM operational.sessions WHERE id = $1', [w.s])).rows[0].q);
    const { idle: i } = await auth.readSession(w.s); expect(idle.secondsLeft(i!)).toBeGreaterThan(590);
    await idle.seen(w.s, i!, 'GET', '/expert/stream'); await idle.seen(w.s, i!, 'GET', '/api/staff/still-here'); expect(await at()).toBeGreaterThan(2900);
    await idle.seen(w.s, i!, 'POST', '/api/staff/still-here'); expect(await at()).toBeLessThan(30);
  });
  it('help is never one of the pages it touches', () => { for (const p of ['/help', '/help/write', '/', '/signin', '/experts', '/api/crisis/tickets']) expect(idle.STAFF_PAGE.test(p), p).toBe(false); });
});
