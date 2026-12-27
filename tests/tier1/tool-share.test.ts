import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { countTools } from '../../src/lib/tool-count.js';

/** F364 (PR-52) — how often he used each tool, sent by him only, to one professional whose care he is in. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 tool-share SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('his tool count (Tier 1)', () => {
  let t: typeof import('../../src/lib/server/tool-share'), n: typeof import('../../src/lib/server/notifications'), log: typeof import('../../src/lib/server/access-log'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client; const ids: string[] = [];
  const one = async (role: string, status = 'none') => { const handle = 'tu_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; ids.push(id); return { id, handle }; };
  const book = async (man: string, pro: string) => (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() - interval '1 day', 'confirmed') RETURNING id`, [man, pro])).rows[0].id as string;
  const care = async () => { const [man, pro] = [await one('member'), await one('expert', 'verified')]; return { man, pro, booking: await book(man.id, pro.id) }; };
  const count = (tool = 'grounding', times = 2) => countTools(Array.from({ length: times }, (_, i) => ({ tool, at: Date.now() - 8 * 86_400_000 - i * 120_000 })), t.TOOL_SHARE.weeks);
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); [t, n, log, rights] = await Promise.all([import('../../src/lib/server/tool-share'), import('../../src/lib/server/notifications'), import('../../src/lib/server/access-log'), import('../../src/lib/server/rights')]); });
  afterAll(async () => { await owner.query('DELETE FROM clinical.tool_shares WHERE man_ref = ANY($1::uuid[])', [ids]); await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])', [ids]); await owner.end(); });

  it('he sends it, his professional opens it, he sees that; nobody else can; the newest takes the place of the old', async () => {
    const { man, pro } = await care(), stranger = await one('expert', 'verified'), other = await care();
    expect(await t.sendTools(man.id, stranger.id, count())).toEqual({ ok: false, reason: 'none' }); expect((await t.myToolShares(man.id)).stopped).toBe(false);
    expect(await t.sendTools(man.id, pro.id, count())).toEqual({ ok: true }); const [first] = await t.sharedWith(pro.id); expect(first).toMatchObject({ man: man.id, handle: man.handle });
    for (const p of [stranger.id, other.pro.id, man.id]) expect(await t.openShare(p, first.id)).toEqual({ ok: false, reason: 'none' });
    expect(await t.openShare(pro.id, first.id)).toMatchObject({ ok: true, handle: man.handle, count: count() });
    expect((await log.accessLogFor(man.id)).map((r) => JSON.stringify(r)).join()).toContain("tool_count");
    expect(await Promise.all([3, 4].map((k) => t.sendTools(man.id, pro.id, count('worry-time', k))))).toEqual([{ ok: true }, { ok: true }]);
    const now = await t.sharedWith(pro.id); expect(now).toHaveLength(1); expect(now[0].id).not.toBe(first.id); expect(await t.openShare(pro.id, first.id)).toEqual({ ok: false, reason: 'none' });
    await expect.poll(async () => (await n.listNotifications(pro.id)).map((x) => x.why)).toContain('toolsSent');
    const seen = [await n.listNotifications(pro.id), (await owner.query('SELECT meta FROM audit.log WHERE actor = ANY($1)', [[man.id, pro.id]])).rows, (await owner.query('SELECT body_enc FROM clinical.tool_shares WHERE man_ref = $1', [man.id])).rows[0].body_enc.toString('latin1')];
    expect(JSON.stringify(seen)).not.toMatch(/worry-time|grounding/); await expect(owner.query('UPDATE clinical.tool_shares SET sent_at = now() WHERE man_ref = $1', [man.id])).rejects.toThrow(/never changes/);
  });

  it('he stops it, or the care ends, and it is closed; a later yes does not open the old one', async () => {
    const a = await care(), b = await care(); for (const x of [a, b]) await t.sendTools(x.man.id, x.pro.id, count());
    const [sa] = await t.sharedWith(a.pro.id), [sb] = await t.sharedWith(b.pro.id), second = await one('expert', 'verified'); await book(a.man.id, second.id);
    await t.stopTools(a.man.id); expect(await t.sharedWith(a.pro.id)).toEqual([]); expect(await t.openShare(a.pro.id, sa.id)).toEqual({ ok: false, reason: 'none' }); expect((await t.myToolShares(a.man.id)).sent.map((s) => s.open)).toEqual([false]);
    await t.sendTools(a.man.id, second.id, count()); expect(await t.openShare(a.pro.id, sa.id)).toEqual({ ok: false, reason: 'none' }); expect(await t.sharedWith(second.id)).toHaveLength(1);
    await owner.query(`UPDATE operational.bookings SET status = 'cancelled' WHERE id = $1`, [b.booking]); expect(await t.openShare(b.pro.id, sb.id)).toEqual({ ok: false, reason: 'none' });
  });

  it('only a count of ours is taken: known tools, whole numbers, the right weeks', async () => {
    const { man, pro } = await care(), good = count(), row = good.tools[0], w = t.TOOL_SHARE.weeks;
    const bad = [{ ...good, tools: [] }, { ...good, from: '2020-01-06' }, { ...good, from: '2026-12-29' }, { ...good, tools: [{ ...row, tool: 'a word he never saw' }] }, { ...good, tools: [row, row] }, { ...good, tools: [{ ...row, n: Array(w).fill(0) }] }, { ...good, tools: [{ ...row, n: Array(w - 1).fill(1) }] }, { ...good, tools: [{ ...row, n: Array(w).fill(1.5) }] }, { ...good, tools: [{ ...row, n: Array(w).fill(-1) }] }];
    for (const c of bad) expect(await t.sendTools(man.id, pro.id, c), JSON.stringify(c)).toEqual({ ok: false, reason: 'empty' });
    expect((await t.myToolShares(man.id)).sent).toEqual([]); expect((await owner.query(`SELECT 1 FROM operational.consent_records WHERE account_id = $1 AND purpose = 'tool_share'`, [man.id])).rowCount).toBe(0);
  });

  it('it is in his download, and goes with either account', async () => {
    const a = await care(), b = await care(); for (const x of [a, b]) await t.sendTools(x.man.id, x.pro.id, count());
    expect((await rights.exportData(a.man.id)).toolCountsYouSent).toMatchObject({ youStoppedIt: false, sent: [{ to: a.pro.handle, openToThem: true, tools: [{ timesEachWeek: count().tools[0].n }] }] });
    await t.forgetToolShares(a.man.id); await t.forgetToolShares(b.pro.id); expect((await owner.query('SELECT 1 FROM clinical.tool_shares WHERE man_ref = ANY($1::uuid[])', [[a.man.id, b.man.id]])).rowCount).toBe(0);
  });
});
