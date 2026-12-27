import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** MD-10 from a member's name (L981): what the team told him before, what is open about him, and nothing else of his. Written first. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 member panel SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('MD-10: one man, opened by his name', () => {
  let lib: any, page: any, reports: any, db: pg.Client; type Man = { id: string; handle: string }; let mod: Man, admin: Man;
  const as = (m: Man, role = 'moderator') => ({ accountId: m.id, role });
  const account = async (role = 'member'): Promise<Man> => { const handle = 'mp_' + randomBytes(5).toString('hex'); return { handle, id: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, [handle, role])).rows[0].id }; };
  const post = async (m: Man, body = 'synthetic words') => (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', $2) RETURNING id`, [m.id, body])).rows[0].id as string;
  const report = async (by: Man, kind: string, ref: string) => { expect((await reports.fileReport(by.id, { kind, ref, roomId: null, reason: 'synthetic reason' })).ok).toBe(true); return (await db.query('SELECT id FROM operational.reports WHERE reporter_account_id = $1 AND target_ref = $2', [by.id, ref])).rows[0].id as string; };
  const told = (m: Man, kind: string, reason: string, undone = false) => db.query(`INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, room_id, reason, undone_at, decided_by) VALUES ($1, $2, 'post', gen_random_uuid(), 'father', $3, CASE WHEN $4 THEN now() END, $5)`, [m.id, kind, reason, undone, mod.id]);
  const reads = async (m: Man, by: Man) => (await db.query(`SELECT 1 FROM audit.log WHERE event_type = 'record.read' AND actor = $1 AND meta->'subjects' ? $2`, [by.id, m.id])).rowCount;
  const opened = async (by: Man) => (await db.query(`SELECT meta FROM audit.log WHERE event_type = 'moderate.member_opened' AND actor = $1 ORDER BY id`, [by.id])).rows.map((r) => r.meta);
  beforeAll(async () => {
    [lib, page, reports] = await Promise.all([import('../../src/lib/server/member-panel'), import('../../src/routes/moderate/man/+page.server'), import('../../src/lib/server/reports')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await (await import('../../src/lib/server/posts')).ensureRooms(); [mod, admin] = [await account('moderator'), await account('admin')];
    return async () => { await db.query(`DELETE FROM operational.reports WHERE reporter_account_id IN (SELECT id FROM operational.accounts WHERE handle LIKE 'mp\\_%')`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'mp\\_%'`); await db.end(); };
  });

  it('shows what he was told before, newest first, with what was taken back, and the open reports about him, his post or his shoutout', async () => {
    const man = await account(), mate = await account(), other = await account(); await told(man, 'removal', 'rule one', true); await told(man, 'warning', 'rule two'); await told(other, 'warning', 'not his');
    const p = await post(man), a = await report(mate, 'post', p), b = await report(mate, 'member', man.handle), gone = await report(other, 'post', p); await db.query(`UPDATE operational.reports SET status = 'kept', decided_at = now(), decided_by = $2, decision_note = 'x' WHERE id = $1`, [gone, mod.id]); await report(mate, 'post', await post(other));
    const got = await lib.memberPanel(as(mod), man.handle.toUpperCase(), 'synthetic: a pattern'); expect(got.handle).toBe(man.handle);
    expect(got.told.map((n: any) => [n.kind, n.reason, n.undone])).toEqual([['warning', 'rule two', false], ['removal', 'rule one', true]]); expect(got.open.map((r: any) => r.id).sort()).toEqual([a, b].sort());
  });
  it('never his words, who reported him, his private things, or that a person looks after him', async () => {
    const man = await account(), mate = await account(), p = await post(man, 'words of his ' + man.id); await report(mate, 'post', p);
    await db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version) VALUES ($1, $2, 'distress', '{synthetic}', 'mp-synthetic')`, [p, man.id]);
    const got = await lib.memberPanel(as(mod), man.handle, 'synthetic'), text = JSON.stringify(got); for (const no of ['words of his', mate.handle, mate.id, man.id, 'synthetic reason']) expect(text, no).not.toContain(no);
    expect(Object.keys(got).sort()).toEqual(['ban', 'handle', 'more', 'open', 'self', 'staff', 'told']); expect(Object.keys(got.open[0]).sort()).toEqual(['at', 'id', 'kind']);
    const plain = await account(); await report(mate, 'post', await post(plain)); const same = await lib.memberPanel(as(mod), plain.handle, 'synthetic'); expect({ ...got, handle: '', open: got.open.map((o: any) => o.kind) }).toEqual({ ...same, handle: '', open: same.open.map((o: any) => o.kind) });
  });
  it('moderators and admins only, by the role they have now, and only with a reason', async () => {
    const man = await account();
    for (const x of [as(man, 'member'), as(man, 'expert'), as(man, 'moderator')]) await expect(lib.memberPanel(x, man.handle, 'why')).rejects.toThrow('forbidden');
    await expect(lib.memberPanel(as(mod), man.handle, '  ')).rejects.toThrow('reason'); expect(await reads(man, mod)).toBe(0); expect((await lib.memberPanel(as(admin, 'admin'), man.handle, 'why')).handle).toBe(man.handle);
    const at = (role: string, body: Record<string, string>) => page.actions.default({ locals: { session: { accountId: man.id, sessionId: 's', handle: 'x', role, expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: true } }, request: new Request('http://localhost/x', { method: 'POST', body: new URLSearchParams({ name: man.handle, ...body }) }) });
    for (const role of ['member', 'expert']) await expect(at(role, { why: 'x' })).rejects.toMatchObject({ status: 403 }); expect(await at('moderator', {})).toMatchObject({ status: 400, data: { man: null } });
    for (const role of ['member', 'expert']) expect(() => page.load({ locals: { session: { accountId: man.id, sessionId: 's', handle: 'x', role, expertStatus: 'verified', mfaEnrolled: true } }, setHeaders: () => {} })).toThrow(); // the page itself
  });
  it('each opening is written down with the reason, and he sees in his own log that he was read; a name nobody has is nothing, and no guess is confirmed', async () => {
    const man = await account(), who = await account('moderator'); await lib.memberPanel(as(who), man.handle, 'synthetic: twice this week'); expect(await opened(who)).toEqual([{ reason: 'synthetic: twice this week' }]); expect(await reads(man, who)).toBe(1);
    expect(await lib.memberPanel(as(who), 'nobody_' + randomBytes(4).toString('hex'), 'synthetic')).toBeNull(); const leaving = await account(); await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [leaving.id]); expect(await lib.memberPanel(as(who), leaving.handle, 'synthetic')).toBeNull(); expect(await reads(leaving, who)).toBe(0);
  });
  it('a name nobody has is written down too, without the name; and every try counts towards the limit there is already', async () => {
    const who = await account('moderator'), man = await account(), typed = 'nobody_' + randomBytes(4).toString('hex'); expect(await lib.memberPanel(as(who), typed, 'synthetic guess')).toBeNull();
    const none = (await db.query(`SELECT meta FROM audit.log WHERE event_type = 'moderate.member_none' AND actor = $1`, [who.id])).rows.map((r) => r.meta); expect(none).toEqual([{ reason: 'synthetic guess' }]);
    const most = 20 * Number(process.env.RATE_LIMIT_MULTIPLIER ?? 1); for (let i = 1; i < most; i += 25) await Promise.all(Array.from({ length: Math.min(25, most - i) }, () => lib.memberPanel(as(who), typed, 'synthetic guess')));
    expect(await lib.memberPanel(as(who), man.handle, 'synthetic')).toBe('too_many'); expect(await reads(man, who)).toBe(0);
    expect((await db.query(`SELECT 1 FROM audit.log WHERE event_type = 'moderate.member_refused' AND actor = $1`, [who.id])).rowCount).toBe(1); // the one more that sets off the alert
  });
  it('the alert for many private things opened counts look-ups, names nobody has, and facts for an outside report', async () => {
    const { runDetectors } = await import('../../src/lib/server/monitor-core.js'), cfg = (await import('../../config/monitor.v0.json')).default, most = cfg.detectors.decrypt_volume.hardCeilingPerActor, who = await account('moderator');
    const now = new Date(Date.parse('2001-03-01T08:00:00Z') + (randomBytes(2).readUInt16BE(0) % 3000) * 86400e3); // a day no other test writes in
    await db.query('BEGIN'); try {
      for (let i = 0; i <= most; i++) await db.query(`INSERT INTO audit.log (at, actor, event_type) VALUES ($1::timestamptz - interval '1 minute', $2, $3)`, [now, who.id, ['moderate.member_opened', 'moderate.member_none', 'outside.decrypt', 'moderate.member_refused'][i % 4]]);
      const alerts = await runDetectors({ q: (t: string, v?: unknown[]) => db.query(t, v), now, cfg, only: ['decrypt_volume'] } as never); expect(alerts).toMatchObject([{ summary: { hardCeilingHit: true, mostByOneActor: most + 1 } }]); expect(JSON.stringify(alerts)).not.toContain(who.id);
    } finally { await db.query('ROLLBACK'); }
  });
  it('his own page offers nothing about himself, and does not show who asked for a ban', async () => {
    const own = await account('moderator'); await told(own, 'warning', 'synthetic'); expect(await lib.memberPanel(as(own), own.handle, 'synthetic')).toMatchObject({ self: true, told: [], open: [], ban: null });
    const man = await account(); await db.query(`INSERT INTO operational.bans (account_id, reason, staff_note, asked_by) VALUES ($1, 'synthetic', 'synthetic secret note', $2)`, [man.id, own.id]); const got = await lib.memberPanel(as(mod), man.handle, 'synthetic'); expect(got.ban).toBe('asked'); expect(JSON.stringify(got)).not.toMatch(/secret note/); expect(JSON.stringify(got)).not.toContain(own.handle);
    expect((await lib.memberPanel(as(mod), admin.handle, 'synthetic')).staff).toBe(true);
  });
});
