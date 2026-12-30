import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L812: a professional's desk listed only the 20 requests he took FIRST. Nothing closes a request yet, so after 20 the next
 * one he took, a Tier 1 included, never showed: he could not read the man's words or keep the request his.
 * Real database (clinical); synthetic ids.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 taken-requests SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the requests a professional has taken (Tier 1, L812)', () => {
  const EXPERT = randomUUID(), made: string[] = [];
  let triage: typeof import('../../src/lib/server/triage'), load: (e: unknown) => Promise<{ mine: { id: string; severity_tier: number | null }[] }>;
  let cl: pg.Pool;
  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    load = (await import('../../src/routes/expert/+page.server')).load as never;
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
  });
  afterAll(async () => { // so no later test or queue meets them
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [made]);
    await cl.end();
  });
  const take = async (tier: 1 | 2) => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: tier === 1 ? 'not_safe' : 'not_ok' } as Parameters<typeof triage.raiseTicket>[0]);
    made.push(ticketId);
    await cl.query('UPDATE clinical.crisis_tickets SET severity_tier = $2 WHERE id = $1', [ticketId, tier]);
    expect(await triage.claimTicket(ticketId, EXPERT)).toBe(true);
    return ticketId;
  };
  const desk = async () => (await load({
    locals: { session: { accountId: EXPERT, role: 'expert', handle: 'desk_test', expertStatus: 'verified', mfaEnrolled: true } },
    url: new URL('https://x/expert'), setHeaders: () => {}
  })).mine.map((m) => m.id);

  it('after twenty-five others, the Tier 1 he takes now is on his desk, first; none of the others is lost', async () => {
    const others: string[] = [];
    for (let i = 0; i < 25; i++) others.push(await take(2));
    const now = await take(1);
    expect(await desk()).toEqual([now, ...others]);
  });
});
