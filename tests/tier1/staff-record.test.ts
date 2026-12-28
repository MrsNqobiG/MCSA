import { beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';

/** L1143 (MD-22, PR-42): each staff member reads what the app recorded about their own work, and nobody else's. Real audit store. */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 staff-record SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a staff member\'s own record (Tier 1)', () => {
  let log: typeof import('../../src/lib/server/audit')['auditEvent'], record: typeof import('../../src/lib/server/staff-record')['staffRecord'];
  beforeAll(async () => { log = (await import('../../src/lib/server/audit')).auditEvent; record = (await import('../../src/lib/server/staff-record')).staffRecord; });

  it('shows only their own work, newest first, with the reason they typed and never whom it was about', async () => {
    const me = randomUUID(), other = randomUUID(), man = randomUUID();
    await log(me, 'moderate.queue_viewed', { reason: 'my evening shift' });
    for (let i = 0; i < 3; i++) await log(me, 'record.read', { subjects: [man], what: 'report_review', role: 'moderator' });
    await log(me, 'report.decided', { reportId: man, decision: 'removed' });
    await log(other, 'moderate.queue_viewed', { reason: 'somebody else' });
    const { lines, more } = await record(me);
    expect(more).toBe(false); expect(lines.map((l) => l.what)).toEqual(expect.arrayContaining(['You decided a report', "You opened a page that showed men's details", 'You opened the moderation page']));
    expect(lines[0]).toMatchObject({ what: 'You decided a report', outcome: 'removed', reason: '' }); expect(lines.at(-1)).toMatchObject({ reason: 'my evening shift', times: 1 });
    expect(lines.reduce((n, l) => n + l.times, 0)).toBe(5);
    expect(JSON.stringify(lines)).not.toContain(man); expect(JSON.stringify(lines)).not.toContain('somebody else');
    expect(Object.keys(lines[0]).sort()).toEqual(['at', 'outcome', 'reason', 'times', 'what']);
  });
  it('leaves out what they do as a member, their own care conversation included', async () => {
    const me = randomUUID();
    await log(me, 'post.created', { postId: 'p' }); await log(me, 'checkin.recorded'); await log(me, 'clinical.care_read', { role: 'member', ticketId: 't' }); await log(me, 'clinical.care_posted', { role: 'member', ticketId: 't' });
    expect(await record(me)).toEqual({ lines: [], more: false });
  });
  it('stops at the most recent 200 and says there are more', async () => {
    const me = randomUUID(); for (let i = 0; i < 201; i++) await log(me, i % 2 ? 'oncall.on' : 'oncall.off');
    const r = await record(me); expect(r.more).toBe(true); expect(r.lines).toHaveLength(200); expect(r.lines[0].what).toBe('You came off call');
  }, 60_000);
});
