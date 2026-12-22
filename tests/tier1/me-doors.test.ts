import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** J1 — /api/me carries the account's doors: "Your men" appears only once a mentorship row names him as the grootman. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL);
if (!HAVE_DB) console.error('TIER-1 me-doors SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('/api/me doors', () => {
  let id: typeof import('../../src/lib/server/identity');
  let me: typeof import('../../src/routes/api/me/+server');
  let op: pg.Pool;
  const join = async () => {
    const handle = 'D_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle };
  };
  const doors = async (a: { accountId: string; handle: string }) => {
    const session = { id: 's', accountId: a.accountId, handle: a.handle, role: 'member', expertStatus: 'none', mfaEnrolled: false };
    const body = await (await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session } })).json();
    return (body.doors as { href: string }[]).map((d) => d.href);
  };
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    me = await import('../../src/routes/api/me/+server');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('a man with no mentorship has no "Your men"; once he mentors someone he has it; the man he mentors does not', async () => {
    const man = await join();
    const groot = await join();
    expect(await doors(groot)).not.toContain('/grootman');
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man.accountId, groot.accountId]);
    expect(await doors(groot)).toContain('/grootman');
    expect(await doors(man)).not.toContain('/grootman');
    expect(await doors(man)).toContain('/goals');
    // an ended mentorship is no longer a door
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [groot.accountId]);
    expect(await doors(groot)).not.toContain('/grootman');
  });

  it('signed out: no doors field at all', async () => {
    const body = await (await (me.GET as unknown as (e: unknown) => Promise<Response>)({ locals: { session: null } })).json();
    expect(body).toEqual({ signedIn: false });
  });
});
