import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import { CARD, DM_CARD, cardLink } from '../../src/lib/share-card.js';

/** F442 (A6 in a DM) — a sticker is a message of its own, one of seven, and never goes to or from a professional (MDR). Real database, synthetic people. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 dm-stickers SKIPPED: databases not configured. Not closable on a skip.');

describe('the mark', () => {
  it('belongs to a private message, and is no link', () => { expect(DM_CARD.test('sticker')).toBe(true); expect(CARD.test('sticker')).toBe(false); expect(cardLink('sticker')).toBeNull(); });
});
describe.skipIf(!HAVE_DB)('stickers in a private message', () => {
  let dm: typeof import('../../src/lib/server/dm'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client;
  const one = async (role: string) => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id, handle`, ['st_' + randomBytes(5).toString('hex'), role, role === 'expert' ? 'verified' : 'none'])).rows[0] as { id: string; handle: string };
  const pair = async (x: string, y: string) => { const [a, b] = [await one(x), await one(y)], [p, q] = [a.id, b.id].sort(); return { a, b, t: (await owner.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES ($1, $2, $3) RETURNING id`, [p, q, a.id])).rows[0].id as string }; };
  beforeAll(async () => {
    [dm, rights] = await Promise.all([import('../../src/lib/server/dm'), import('../../src/lib/server/rights')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'st\\_%'`); await owner.end(); };
  });

  it('two men: it arrives once, marked, in the inbox by its words, and in his file', async () => {
    const { a, b, t } = await pair('member', 'member'), ref = randomUUID();
    const sent = await dm.send(a.id, t, 'Respect', ref, 'sticker'); expect(sent).toMatchObject({ ok: true }); expect(await dm.send(a.id, t, 'Respect', ref, 'sticker')).toEqual(sent);
    const his = (await dm.messages(b.id, t))!; expect(his).toMatchObject({ stickers: true }); expect(his.messages.map((m) => [m.body, m.card])).toEqual([['Respect', 'sticker']]);
    expect((await dm.threads(b.id))[0]).toMatchObject({ last: 'Respect' }); expect(JSON.stringify(await rights.exportData(a.id))).toContain('"sticker"');
  });
  it('only the seven: no other words, however they are sent, and it can be deleted but not changed', async () => {
    const { a, t } = await pair('member', 'moderator');
    expect(await dm.send(a.id, t, 'Words of his own', randomUUID(), 'sticker')).toEqual({ ok: false, reason: 'bad_request' });
    const s = (await dm.send(a.id, t, 'Celebrate', randomUUID(), 'sticker')) as { ok: true; id: string };
    expect(await dm.editMessage(a.id, t, s.id, 'Words of his own')).toMatchObject({ ok: false }); expect((await dm.messages(a.id, t))!.messages[0]).toMatchObject({ body: 'Celebrate', edited: false });
    expect(await dm.deleteMessage(a.id, t, s.id)).toEqual({ ok: true }); expect((await dm.messages(a.id, t))!.messages[0]).toMatchObject({ body: '', card: null, deleted: true });
    await expect(owner.query(`UPDATE operational.dm_messages SET card = 'stickers' WHERE id = $1`, [s.id])).rejects.toThrow(/card_check/);
  });
  it('never to or from a professional, also with a confirmed session; words still go', async () => {
    const { a, b, t } = await pair('member', 'expert');
    await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status) VALUES ($1, $2, 'Text', 'Mon', '10:00', 'confirmed')`, [a.id, b.id]);
    for (const me of [a, b]) { expect((await dm.messages(me.id, t))).toMatchObject({ stickers: false }); expect(await dm.send(me.id, t, 'Respect', randomUUID(), 'sticker')).toEqual({ ok: false, reason: 'no_stickers' }); expect(await dm.send(me.id, t, 'Respect', randomUUID())).toMatchObject({ ok: true }); }
  });
});
