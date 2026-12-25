import { describe, it, expect, beforeAll } from 'vitest';
import { randomBytes } from 'node:crypto';
import pg from 'pg';

/** F35 (N34, ST-19): the receipts say what he answered, with the words he saw, and which answer counts now. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
describe.skipIf(!HAVE_DB)('consent receipts (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), rc: typeof import('../../src/lib/server/receipts'), rights: typeof import('../../src/lib/server/rights'), staff: typeof import('../../src/lib/server/staff-read'), words: typeof import('../../src/lib/server/consent-wording'), owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth'); rc = await import('../../src/lib/server/receipts'); rights = await import('../../src/lib/server/rights'); staff = await import('../../src/lib/server/staff-read'); words = await import('../../src/lib/server/consent-wording');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return () => owner.end();
  });
  const man = async () => {
    const r = (await id.signUp({ handle: 'rc_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return (await auth.getSession(r.sessionId))!.accountId;
  };

  it('numbers are his own, newest first; an answer he changed is not the one that counts', async () => {
    const a = await man(), b = await man();
    const first = await rc.receipts(b);
    expect(first.map((r) => r.n)).toEqual([7, 6, 5, 4, 3, 2, 1]);
    await id.recordConsent(b, 'research', true);
    await id.recordConsent(b, 'research', false);
    const all = await rc.receipts(b), research = all.filter((r) => r.title === all[0].title);
    expect(all).toHaveLength(9);
    expect(research.map((r) => [r.granted, r.canChange])).toEqual([[false, true], [true, false], [false, false]]);
    expect(research[0].status).toBe('No, and it counts now');
    expect(research[1].status).toMatch(/^Yes, until we got your next answer on /);
    expect(await rc.receipts(a)).toHaveLength(7);
  });

  it('a yes to one moment is never shown as standing, and carries its words', async () => {
    const a = await man();
    await id.recordOnceConsent(a, 'crisis_request_once', randomBytes(8).toString('hex'), null);
    const [r] = await rc.receipts(a);
    expect(r).toMatchObject({ title: 'Sending one help request', listTitle: 'A private choice', status: 'Yes, that once', canChange: false });
    expect(r.wording).toBe(words.wordings().get('crisis_request_once')!.wording);
    expect((await rc.receipts(a)).find((x) => x.title === 'You are 18 or older')).toMatchObject({ status: 'Yes, that once', canChange: false });
  });

  it('each receipt carries the words kept with it, even after the words change; a private Fireside is not named in the list, and leaving reads as stopped', async () => {
    const a = await man(), v = 'old-' + randomBytes(6).toString('hex');
    await owner.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, 'research', 'Older words — as they were')`, [v]);
    await owner.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) VALUES ($1, 'research', true, $2)`, [a, v]);
    await id.recordConsent(a, 'research', false);
    await id.recordConsent(a, 'fireside_private', true);
    await id.recordConsent(a, 'fireside_private', false);
    const [left, joined, now, old] = await rc.receipts(a);
    expect([old.version, old.wording, old.granted]).toEqual([v, 'Older words — as they were', true]);
    expect(now.wording).toBe(words.wordings().get('research')!.wording);
    expect([joined.status, left.status]).toEqual(['Yes, until you leave that Fireside', 'You stopped it']);
    expect([joined.listTitle, left.listTitle]).toEqual(['A private choice', 'A private choice']);
  });

  it('his data file lists the staff members who read something of his, by role only', async () => {
    const a = await man(), mod = await man();
    await staff.recordStaffRead({ accountId: mod, role: 'moderator' }, [a], 'report_review');
    const file = await rights.exportData(a);
    expect(file.whoHasSeenYourRecord.map((l) => l.line)).toEqual(['A moderator read something of yours, while checking posts and profiles.']);
    expect(JSON.stringify(file)).not.toContain(mod);
  });
});
