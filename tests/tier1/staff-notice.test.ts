import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/staff-notice.v0.json';

/** F180 (MD-01) — staff read what is written down about them, and again when the words change. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-notice SKIPPED: databases not configured. Not closable on a skip.');

describe('the words and their version', () => {
  it('the words can only change with a new version, a new hash and a line that says what changed', async () => {
    const { WORDING } = await import('../../src/lib/server/staff-notice');
    expect(WORDING, 'the words changed: raise version, set wording to this hash, and add a line to changed').toBe(cfg.wording);
    for (let v = 2; v <= cfg.version; v++) expect((cfg.changed as Record<string, string>)[String(v)]?.length ?? 0).toBeGreaterThan(10);
  });
});

describe.skipIf(!HAVE_DB)('the staff notice', () => {
  let n: typeof import('../../src/lib/server/staff-notice'), owner: pg.Client, me: string;
  beforeAll(async () => {
    n = await import('../../src/lib/server/staff-notice'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    me = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'moderator', 'x') RETURNING id`, ['sn_' + randomBytes(4).toString('hex')])).rows[0].id;
    return async () => { await owner.end(); };
  });
  const lines = async () => (await owner.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'staff.notice_read'`, [me])).rows;

  it('words that changed while his page was open are not taken as read; the right ones are, once, with their hash', async () => {
    expect(await n.noticeRead(me)).toBeNull(); expect(await n.readNotice(me, 'f'.repeat(64))).toBe(false); expect(await n.noticeRead(me)).toBeNull();
    expect(await n.readNotice(me, n.WORDING)).toBe(true); const first = await n.noticeRead(me); expect(first).toMatchObject({ current: true, version: cfg.version, changed: [] });
    expect(await n.readNotice(me, n.WORDING)).toBe(true); expect((await n.noticeRead(me))!.at).toBe(first!.at); expect((await lines()).map((l) => l.meta)).toEqual([{ version: cfg.version, wording: n.WORDING }]);
  });
  it('older words ask again, and it is in his own data copy', async () => {
    await owner.query(`UPDATE operational.staff_notice_read SET wording = $2, version = 0 WHERE account_id = $1`, [me, 'a'.repeat(64)]);
    expect(await n.noticeRead(me)).toMatchObject({ current: false }); expect(await n.readNotice(me, n.WORDING)).toBe(true); expect(await n.noticeRead(me)).toMatchObject({ current: true });
    expect((await (await import('../../src/lib/server/rights')).exportData(me)).staffNotice).toMatchObject({ version: cfg.version });
  });
});
