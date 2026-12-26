import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/moderation.v0.json';

/**
 * L839 (MD-07, MD-08, MD-18, /moderate). Written first. Real database.
 * The rule: one moderator has a report while he reads it. Others see that it is taken and until when, not by whom, not why, and none of its words;
 * they can't decide it. It goes back when he gives it back, decides it, ends his shift, or his time runs out. Never the distress queue.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 moderation holds SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('one moderator has a report while he reads it', () => {
  let H: typeof import('../../src/lib/server/moderation-holds'), R: typeof import('../../src/lib/server/reports'), P: typeof import('../../src/lib/server/post-holds'), S: typeof import('../../src/lib/server/shifts'), page: any, queue: any, heldPage: any, db: pg.Client;
  type Who = { accountId: string; role: string; handle: string }; let a: Who, b: Who, man: Who, other: Who;
  const one = async (role: string): Promise<Who> => { const handle = 'mh_' + randomBytes(5).toString('hex'); return { handle, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id }; };
  const post = async (body: string, by = man) => (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', $2) RETURNING id`, [by.accountId, body])).rows[0].id as string;
  const report = async (body = 'synthetic words', by = man) => { const p = await post(body, by); expect((await R.fileReport(other.accountId, { kind: 'post', ref: p, reason: 'synthetic reason' })).ok).toBe(true); return (await db.query('SELECT id FROM operational.reports WHERE target_ref = $1', [p])).rows[0].id as string; };
  const held = async (body = 'synthetic held words') => { const p = await post(body); return (await db.query(`WITH x AS (UPDATE operational.posts SET hidden = true WHERE id = $1) INSERT INTO operational.post_holds (post_id, kind) VALUES ($1, 'link') RETURNING id`, [p])).rows[0].id as string; };
  const at = (m: Who, path: string) => ({ locals: { session: { accountId: m.accountId, role: m.role, mfaEnrolled: true } }, url: new URL(`https://localhost${path}?why=synthetic`), setHeaders: () => {} });
  const open = (m: Who, id: string) => page.load({ ...at(m, `/moderate/report/${id}`), params: { id } });
  const act = (from: any, name: string, m: Who, f: Record<string, string>, id = '') => from.actions[name]({ ...at(m, '/moderate'), params: { id }, request: new Request('https://localhost/x', { method: 'POST', body: new URLSearchParams(f) }) }).catch((e: any) => e);
  const over = (col: 'report_id' | 'hold_id', id: string) => db.query(`UPDATE operational.moderation_holds SET until_at = now() - interval '1 second' WHERE ${col} = $1`, [id]);
  const seen = (who: Who, by: Who) => db.query('SELECT count(*)::int AS n FROM audit.log WHERE actor = $1 AND event_type LIKE $2 AND meta::text LIKE $3', [by.accountId, '%', `%${who.accountId}%`]).then((r) => r.rows[0].n as number);

  beforeAll(async () => {
    [H, R, P, S, page, queue, heldPage] = await Promise.all([import('../../src/lib/server/moderation-holds'), import('../../src/lib/server/reports'), import('../../src/lib/server/post-holds'), import('../../src/lib/server/shifts'), import('../../src/routes/moderate/report/[id]/+page.server'), import('../../src/routes/moderate/+page.server'), import('../../src/routes/moderate/held/+page.server')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await (await import('../../src/lib/server/posts')).ensureRooms();
    [a, b, man, other] = [await one('moderator'), await one('moderator'), await one('member'), await one('member')];
    return async () => { await db.query(`DELETE FROM operational.reports WHERE reporter_account_id = $1`, [other.accountId]); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'mh\\_%'`); await db.end(); };
  });

  it('opening a report takes it; the next one reads that it is taken and until when, and nothing else', async () => {
    const id = await report('words only one may read'), mine = await open(a, id); expect(mine.report?.id).toBe(id);
    const left = new Date(mine.until).getTime() - Date.now(); expect(left).toBeGreaterThan((cfg.holdMinutes - 1) * 60_000); expect(left).toBeLessThanOrEqual(cfg.holdMinutes * 60_000 + 1000);
    const before = await seen(man, b), his = await open(b, id); expect(his.report).toBeNull(); expect(his.taken).toBe(mine.until);
    expect(JSON.stringify(his)).not.toMatch(new RegExp(`words only one|synthetic reason|${a.handle}|${a.accountId}|${man.handle}`)); expect(await seen(man, b), 'he read nothing, so nothing says he did').toBe(before);
    const q = await queue.load(at(b, '/moderate')); expect(q.items.some((x: any) => x.id === id)).toBe(false); expect(q.taken).toContainEqual({ id, kind: 'post', until: mine.until }); expect(JSON.stringify(q.taken)).not.toMatch(new RegExp(`${a.handle}|${a.accountId}`));
    const own = await queue.load(at(a, '/moderate')); expect(own.items.find((x: any) => x.id === id)).toMatchObject({ until: mine.until }); expect(own.taken.some((x: any) => x.id === id)).toBe(false);
  });

  it('two who open it at the same moment: one has it', async () => {
    for (let i = 0; i < 5; i++) { const id = await report(), got = await Promise.all([open(a, id), open(b, id)]); expect(got.filter((g) => g.report)).toHaveLength(1); expect(got.filter((g) => g.taken)).toHaveLength(1); }
  });

  it('nobody else can decide it, ask his side or ask for a ban; the one who has it can, and one nobody opened is decided as before', async () => {
    const id = await report(); await open(a, id);
    expect(await R.decideReport(b, id, 'removed', 'n', { rule: 'hate' })).toEqual({ ok: false, reason: 'taken' });
    expect(await act(queue, 'decide', b, { id, decision: 'kept', note: 'n' })).toMatchObject({ status: 409, data: { message: expect.stringContaining('Another moderator') } });
    for (const [n, f] of [['step', { step: 'warn', rule: 'hate', toHim: '', note: 'n' }], ['ban', { rule: 'hate', toHim: '', note: 'n' }], ['side', { what: 'x' }]] as [string, Record<string, string>][]) expect(await act(page, n, b, f, id), n).toMatchObject({ status: 409, data: { message: expect.stringContaining('Another moderator') } });
    expect((await db.query('SELECT status, (SELECT hidden FROM operational.posts WHERE id::text = target_ref) AS hidden FROM operational.reports WHERE id = $1', [id])).rows[0]).toEqual({ status: 'open', hidden: false });
    expect((await db.query('SELECT 1 FROM operational.bans WHERE account_id = $1', [man.accountId])).rowCount).toBe(0);
    expect(await R.decideReport(a, id, 'kept', 'fine')).toEqual({ ok: true }); expect((await db.query('SELECT 1 FROM operational.moderation_holds WHERE report_id = $1', [id])).rowCount, 'a decided one is not held').toBe(0);
    expect(await R.decideReport(b, await report(), 'kept', 'fine')).toEqual({ ok: true });
  });

  it('it goes back when he gives it back, when his time runs out, and when his shift ends', async () => {
    const id = await report(); await open(a, id); expect(await act(page, 'giveBack', b, {}, id)).toMatchObject({ status: 303 }); expect((await open(b, id)).report, 'only his own').toBeNull();
    expect(await act(page, 'giveBack', a, {}, id)).toMatchObject({ status: 303 }); expect((await open(b, id)).report?.id).toBe(id); expect((await open(a, id)).report).toBeNull();
    await over('report_id', id); expect((await queue.load(at(a, '/moderate'))).items.some((x: any) => x.id === id)).toBe(true); expect((await open(a, id)).report?.id).toBe(id);
    const h = await held(); expect(await H.take(a, 'post', h)).toMatchObject({ mine: true }); await S.startShift(a.accountId); expect((await S.shiftNow(a.accountId)).holding).toBeGreaterThanOrEqual(2);
    expect(await S.endShift(a.accountId, '')).toEqual({ ok: true }); expect((await S.shiftNow(a.accountId)).holding).toBe(0); expect((await open(b, id)).report?.id).toBe(id); expect(await H.take(b, 'post', h)).toMatchObject({ mine: true });
  });

  it('his time ran out while he wrote: his decision stands if nobody else took it, and is refused if somebody did', async () => {
    const [x, y] = [await report(), await report()]; await open(a, x); await open(a, y); await over('report_id', x); await over('report_id', y); await open(b, y);
    expect(await R.decideReport(a, x, 'kept', 'late but fine')).toEqual({ ok: true }); expect(await R.decideReport(a, y, 'kept', 'late')).toEqual({ ok: false, reason: 'taken' });
  });

  it('a report about a moderator is not his to hold back: opening it does not take it', async () => {
    const id = await report('a moderator wrote this', a); const got = await open(a, id); expect(got.report?.mine).toBe(true); expect(got.until).toBeNull(); expect((await open(b, id)).report?.id).toBe(id);
  });

  it('a post that waits: he takes it, others see no words and can\'t decide it, also not with a whole burst', async () => {
    const h = await held('held words only one may read'), find = async (m: Who) => (await heldPage.load(at(m, '/moderate/held')));
    expect((await find(b)).items.find((x: any) => x.id === h)).toMatchObject({ until: null }); await act(heldPage, 'take', a, { id: h });
    const his = await find(b), mine = (await find(a)).items.find((x: any) => x.id === h); expect(mine.until).toBeTruthy(); expect(his.items.some((x: any) => x.id === h)).toBe(false); expect(his.taken).toContainEqual({ id: h, until: mine.until }); expect(JSON.stringify(his)).not.toContain('held words only one');
    expect(await P.decideHeld(b, h, 'approved', '')).toEqual({ ok: false, reason: 'taken' }); expect(await act(heldPage, 'take', b, { id: h })).toMatchObject({ status: 409 });
    const burst = await import('../../src/lib/server/spam-burst'); expect(await burst.removeBurst(b, [{ holdId: h, seen: '' }], { rule: 'selling' })).toMatchObject({ ok: true, removed: 0, taken: 1 });
    await act(heldPage, 'giveBack', a, { id: h }); expect(await P.decideHeld(b, h, 'approved', '')).toEqual({ ok: true });
  });

  it('only a moderator can take one; a closed or unknown one can\'t be taken; it touches no distress queue', async () => {
    const id = await report(); for (const no of [{ ...man }, { ...man, role: 'expert' }]) expect(await H.take(no, 'report', id)).toBeNull(); expect(await H.take(a, 'report', 'x')).toBeNull();
    await R.decideReport(a, id, 'kept', 'n'); expect(await H.take(a, 'report', id)).toBeNull();
    const fs = await import('node:fs'); for (const f of ['src/lib/server/moderation-holds.ts', 'db/migrations/0184_moderation_holds.sql']) expect(fs.readFileSync(f, 'utf8')).not.toMatch(/clinical\.|review_items|crisis_tickets/);
  });
});
