import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L365 (security review F3, 11 Nov): after a successful reveal, the verify page re-renders the WHOLE queue, but the
 * page logged nothing for it: a verifier who posted a reveal straight away (no GET first) saw every waiting expert, and
 * only one registration.decrypt was written; the other experts' "Who has seen my record" stayed empty. Now:
 *  - every render of the queue writes record.read for every expert shown (the access view already folds a repeat within ten minutes);
 *  - verify.queue_viewed is skipped after a successful reveal only when this verifier opened the queue in the last ten minutes.
 * Written before the fix. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 verify-view-log SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('verify queue view logging (Tier 1, L365)', () => {
  let vl: typeof import('../../src/lib/server/verify-log');
  let au: pg.Pool;
  const count = async (actor: string, type: string) => (await au.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = $2`, [actor, type])).rows[0].n as number;
  const readsOf = async (actor: string, subject: string) => (await au.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'record.read' AND meta->'subjects' ? $2`, [actor, subject])).rows[0].n as number;

  beforeAll(async () => {
    vl = await import('../../src/lib/server/verify-log');
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
  });
  afterAll(async () => { await au.end(); });

  it('a reveal posted with no earlier opening is logged as an opening, and every expert shown gets the read', async () => {
    const me = { accountId: randomUUID(), role: 'moderator' };
    const a = randomUUID(), b = randomUUID();
    await vl.recordQueueView(me, 'synthetic reason', [a, b], { afterReveal: true });
    expect(await count(me.accountId, 'verify.queue_viewed')).toBe(1);
    expect(await readsOf(me.accountId, a)).toBe(1);
    expect(await readsOf(me.accountId, b)).toBe(1);
  });

  it('a reveal right after an opening is not a second opening, but the experts shown still get the read', async () => {
    const me = { accountId: randomUUID(), role: 'moderator' };
    const a = randomUUID();
    await vl.recordQueueView(me, 'synthetic reason', [a], { afterReveal: false });
    await vl.recordQueueView(me, 'synthetic reason', [a], { afterReveal: true });
    expect(await count(me.accountId, 'verify.queue_viewed')).toBe(1);
    expect(await readsOf(me.accountId, a)).toBe(2);
  });

  it("another verifier's opening, or the same verifier's opening with a different reason, does not stand in for this one", async () => {
    const a = { accountId: randomUUID(), role: 'moderator' };
    const b = { accountId: randomUUID(), role: 'moderator' };
    await vl.recordQueueView(a, 'routine check', [], { afterReveal: false });
    await vl.recordQueueView(b, 'routine check', [], { afterReveal: true });
    expect(await count(b.accountId, 'verify.queue_viewed')).toBe(1);
    await vl.recordQueueView(a, 'a different reason', [], { afterReveal: true });
    expect(await count(a.accountId, 'verify.queue_viewed')).toBe(2);
  });

  it('every plain opening is logged, however recent the last one', async () => {
    const me = { accountId: randomUUID(), role: 'admin' };
    await vl.recordQueueView(me, 'synthetic reason', [], { afterReveal: false });
    await vl.recordQueueView(me, 'synthetic reason', [], { afterReveal: false });
    expect(await count(me.accountId, 'verify.queue_viewed')).toBe(2);
  });
});
