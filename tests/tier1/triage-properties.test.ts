import { describe, it, expect, beforeAll } from 'vitest';
import * as fc from 'fast-check';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L136 (worklist #24, P4-3b): properties of LOCKED triage rules against the real database.
 *   - "Reachability never lowers the severity tier" (CLAUDE.md §2, two-axis triage). Axis B has no code yet; the facts
 *     about delivery that DO exist (how late a request is, a flood label, a client ref) must never change the tier of
 *     "I'm not safe" — it is Tier 1 whatever they say.
 *   - The pre-sort never blocks a post: whatever he writes, the post is published (publish first), with or without a
 *     human-review item.
 * Small runs (the database is real); each run is a fresh synthetic account or ticket.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 triage-properties SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('triage properties (Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let posts: typeof import('../../src/lib/server/posts');
  let id: typeof import('../../src/lib/server/identity');
  let cl: pg.Pool, op: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    posts = await import('../../src/lib/server/posts');
    id = await import('../../src/lib/server/identity');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await cl.end(); await op.end(); };
  });

  it('"I\'m not safe" is Tier 1 whatever the delivery facts say (late, flood-labelled, with or without a ref)', async () => {
    await fc.assert(fc.asyncProperty(
      fc.record({
        attemptedSeconds: fc.option(fc.integer({ min: 0, max: 366 * 24 * 3600 }), { nil: undefined }),
        queuedSeconds: fc.option(fc.integer({ min: 0, max: 366 * 24 * 3600 }), { nil: undefined }),
        floodGroup: fc.option(fc.string({ unit: fc.constantFrom(...'0123456789abcdef'), minLength: 8, maxLength: 16 }), { nil: undefined }),
      }),
      fc.boolean(),
      async (meta, withRef) => {
        const clean = Object.fromEntries(Object.entries(meta).filter(([, v]) => v !== undefined));
        const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', meta: clean, ...(withRef ? { clientRef: crypto.randomUUID() } : {}) });
        expect(t.tier).toBe(1);
        expect(t.broadcast).toBe(true);
        const row = (await cl.query(`SELECT severity_tier FROM clinical.crisis_tickets WHERE id = $1`, [t.ticketId])).rows[0];
        expect(row.severity_tier).toBe(1);
      }), { numRuns: 15 });
  });

  it('whatever he writes, the post is published — the pre-sort only adds a review item for a person', async () => {
    const r = await id.signUp({ handle: 'PP_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    const lexicon = JSON.parse((await import('node:fs')).readFileSync('config/lexicon.v1.json', 'utf8')) as { categories: Record<string, { en: string[] }> };
    const terms = Object.values(lexicon.categories).flatMap((c) => c.en ?? []).slice(0, 30);
    await fc.assert(fc.asyncProperty(
      fc.oneof(fc.string({ minLength: 1, maxLength: 200 }), fc.tuple(fc.string({ maxLength: 40 }), fc.constantFrom(...terms), fc.string({ maxLength: 40 })).map(([a, t, b]) => `${a} ${t} ${b}`)),
      async (body) => {
        fc.pre(body.trim().length > 0);
        const res = await posts.createPost({ accountId: r.accountId, roomId: 'father', body });
        expect(res.ok).toBe(true);
        if (!res.ok) return;
        const p = (await op.query(`SELECT deleted_at FROM operational.posts WHERE id = $1`, [res.postId])).rows[0];
        expect(p, 'the post exists').toBeTruthy();
        expect(p.deleted_at).toBeNull();
      }), { numRuns: 20 });
  });
});
