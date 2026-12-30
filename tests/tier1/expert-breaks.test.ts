import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F209 (PR-43): what he did today is counted from his own record and nobody else's; a break never touches the on-call list or a ticket. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 expert breaks SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)("F209: a professional's day and his break (Tier 1)", () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), audit: typeof import('../../src/lib/server/audit'), bk: typeof import('../../src/lib/server/bookings'), day: typeof import('../../src/lib/server/expert-breaks'), rest: typeof import('../../src/lib/server/expert-pause');
  let owner: pg.Pool;
  const NONE = { hoursOnCall: null, reviewedToday: null };
  beforeAll(async () => {
    [id, auth, audit, bk, day, rest] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/auth'), import('../../src/lib/server/audit'), import('../../src/lib/server/bookings'), import('../../src/lib/server/expert-breaks'), import('../../src/lib/server/expert-pause')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
  });
  const pro = async () => {
    const r = await id.signUp({ handle: 'xb_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] });
    const s = (await auth.getSession((r as { sessionId: string }).sessionId))!;
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return s.accountId;
  };

  it('counts his own work today, and never a colleague\'s', async () => {
    const [me, other] = [await pro(), await pro()];
    expect((await day.myLoad(me, NONE)).today).toEqual({ reviewed: 0, opened: 0, taken: 0, answered: 0 });
    for (const [who, type] of [[me, 'review.marked_reviewed'], [me, 'review.marked_reviewed'], [me, 'clinical.decrypt'], [me, 'ticket.claimed'], [me, 'question.answered'], [other, 'review.marked_reviewed']] as const) await audit.auditEvent(who, type, {});
    expect((await day.myLoad(me, NONE)).today).toEqual({ reviewed: 2, opened: 1, taken: 1, answered: 1 });
    expect((await day.myLoad(other, NONE)).today.reviewed).toBe(1);
  });

  it('knows since when he is on call: pressing "on" twice does not start it again, going off ends it', async () => {
    const me = await pro(); expect(await day.myLoad(me, NONE)).toMatchObject({ onCall: false, since: null, hours: null });
    await bk.setOnCall(me, true); const first = (await day.myLoad(me, NONE)).since; expect(first).not.toBeNull();
    await new Promise((r) => setTimeout(r, 20)); await bk.setOnCall(me, true); expect((await day.myLoad(me, NONE)).since).toBe(first);
    await bk.setOnCall(me, false); expect(await day.myLoad(me, NONE)).toMatchObject({ onCall: false, since: null });
    await bk.setOnCall(me, true); const again = (await day.myLoad(me, NONE)).since; expect(again! > first!).toBe(true);
  });

  it('a break leaves him on call; it is offered only at a number somebody set, and never while he is on one', async () => {
    const me = await pro(); await bk.setOnCall(me, true); await audit.auditEvent(me, 'review.marked_reviewed', {});
    expect(await day.myLoad(me)).toMatchObject({ offered: false, limitSet: true, limits: { hoursOnCall: 8, reviewedToday: 10 } }); // F348: the shipped numbers, waiting for the clinician
    for (let i = 0; i < 9; i++) await audit.auditEvent(me, 'review.marked_reviewed', {}); expect(await day.myLoad(me)).toMatchObject({ offered: true, onCall: true, today: { reviewed: 10 } });
    expect(await day.myLoad(me, NONE)).toMatchObject({ offered: false, limitSet: false });
    expect(await day.myLoad(me, { hoursOnCall: null, reviewedToday: 1 })).toMatchObject({ offered: true, limitSet: true });
    await rest.pause(me);
    expect(await day.myLoad(me, { hoursOnCall: null, reviewedToday: 1 })).toMatchObject({ offered: false, onCall: true, paused: expect.any(String) });
    expect(await bk.onCallState(me)).toMatchObject({ active: true });
    await rest.comeBack(me); expect((await day.myLoad(me, NONE)).paused).toBeNull();
  });

  it('reads the two numbers as "at or above", and nothing from one that is not set', () => {
    expect([day.offered(5, 0, { hoursOnCall: 6, reviewedToday: null }), day.offered(6, 0, { hoursOnCall: 6, reviewedToday: null }), day.offered(null, 0, { hoursOnCall: 0, reviewedToday: null }), day.offered(99, 9, { hoursOnCall: null, reviewedToday: 10 }), day.offered(null, 10, { hoursOnCall: null, reviewedToday: 10 }), day.offered(99, 99, NONE)]).toEqual([false, true, false, false, true, false]);
  });
});
