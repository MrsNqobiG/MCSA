import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F164 (PR-42, MD-22) — a staff member reads what is written down about his own work, and nothing about anyone else. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-record SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('my staff record', () => {
  let r: typeof import('../../src/lib/server/staff-record'), a: typeof import('../../src/lib/server/audit'), read: typeof import('../../src/lib/server/staff-read'), owner: pg.Client;
  beforeAll(async () => {
    [r, a, read] = await Promise.all([import('../../src/lib/server/staff-record'), import('../../src/lib/server/audit'), import('../../src/lib/server/staff-read')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });

  it('his own lines only, newest first, with his own reason and never an id', async () => {
    const [me, other, man, ticket] = [1, 2, 3, 4].map(() => randomUUID());
    await a.auditEvent(me, 'auth.signin', {}); await a.auditEvent(me, 'clinical.decrypt', { ticketId: ticket, reason: 'to answer him', role: 'expert' });
    await a.auditEvent(other, 'clinical.decrypt', { ticketId: ticket, reason: 'someone else' });
    await read.recordStaffRead({ accountId: me, role: 'expert' }, [man], 'booking'); await a.auditEvent(me, 'report.decided', { reportId: ticket, reason: 'not a read' }); await a.auditEvent(me, 'something.new', { subject: man });
    const { lines, older } = await r.myStaffRecord(me);
    expect(older).toBeNull();
    expect(lines.map((l) => [l.did, l.reason])).toEqual([['Recorded as "something.new"', null], ['You decided a report', null], ['You opened the sessions, with 1 person on it', null], ['You opened a help request', 'to answer him'], ['You signed in', null]]);
    for (const id of [man, ticket, other]) expect(JSON.stringify(lines)).not.toContain(id);
  });

  it('goes back a page at a time and misses nothing', async () => {
    const me = randomUUID(); for (let i = 0; i < 52; i++) await a.auditEvent(me, i === 0 ? 'oncall.on' : 'auth.signin', {});
    const one = await r.myStaffRecord(me); expect(one.lines).toHaveLength(50); const two = await r.myStaffRecord(me, one.older);
    expect(two.lines.map((l) => l.did)).toEqual(['You signed in', 'You went on call']); expect(two.older).toBeNull();
  });

  it('he sees when his reading was stopped and what the admin wrote, his own only', async () => {
    const [me, other, admin] = [1, 2, 3].map(() => randomUUID()), note = 'synthetic ' + randomBytes(3).toString('hex');
    for (const who of [me, other]) await owner.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 9)`, [who]);
    expect(await r.myHolds(me)).toMatchObject([{ until: null, note: null }]);
    await owner.query('UPDATE operational.staff_holds SET released_at = now(), released_by = $2, release_note = $3 WHERE account_id = $1', [me, admin, note]);
    const h = await r.myHolds(me); expect(h).toMatchObject([{ note }]); expect(h[0].until).toBeTruthy(); expect(JSON.stringify(h)).not.toContain(admin);
  });
});
