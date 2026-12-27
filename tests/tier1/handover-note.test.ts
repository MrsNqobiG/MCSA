import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F357 (PR-46) — the handover note. Tier 1, real database, synthetic words only. The guarantees:
 *  - only for a session he called off with a colleague named, and only with the man's yes to notes; one note, sent once;
 *  - the man reads it first; until he passes it on the colleague learns nothing, not even that there is one;
 *  - he passes it on only to a colleague he booked himself; it closes when he stops it, takes his yes back, or the booking goes;
 *  - each opening is logged first and he can see it; what he read never changes, also not by hand in the database;
 *  - no word in a raw row, the log or a notice; his download has it; his account takes it along, a professional's does not.
 */
const HAVE_DB = ['OPERATIONAL', 'AUDIT', 'OWNER', 'CLINICAL'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 handover-note SKIPPED: database not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a handover note (Tier 1)', () => {
  let h: typeof import('../../src/lib/server/handover-note'), n: typeof import('../../src/lib/server/session-notes'), id: typeof import('../../src/lib/server/identity'), rights: typeof import('../../src/lib/server/rights'), access: typeof import('../../src/lib/server/access-log'), owner: pg.Pool;
  type Who = { id: string; handle: string };
  const WORDS = 'okapi-synthetic-words', none = { ok: false, reason: 'none' };
  const man = async (): Promise<Who> => { const handle = 'H_' + randomBytes(5).toString('hex'), r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!r.ok) throw new Error('signup failed'); return { id: r.accountId, handle }; };
  const pro = async (): Promise<Who> => { const p = await man(); await owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]); return p; };
  const book = async (m: Who, p: Who, status = 'requested', mate?: Who, decided = '0 days') => (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status, suggests_id, decided_at) VALUES ($1, $2, 'Text', 'Mon', '09:00', now() + interval '2 days' + random() * interval '9 days', $3, $4, CASE WHEN $3 <> 'requested' THEN now() - $5::interval END) RETURNING id`, [m.id, p.id, status, mate?.id ?? null, decided])).rows[0].id as string;
  const called = async (yes = true) => { const [m, p, c] = [await man(), await pro(), await pro()]; if (yes) await n.setNotesYes(m.id, true); return { m, p, c, b: await book(m, p, 'declined', c) }; };
  const sent = async () => { const x = await called(); expect(await h.writeHandover(x.p.id, x.b, WORDS)).toEqual({ ok: true }); return { ...x, note: (await h.myHandovers(x.m.id))[0].id }; };
  const passed = async () => { const x = await sent(), his = await book(x.m, x.c); expect(await h.passOn(x.m.id, x.note, h.WORDING)).toEqual({ ok: true }); return { ...x, his }; };
  beforeAll(async () => { owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 3 }); [h, n, id, rights, access] = await Promise.all([import('../../src/lib/server/handover-note'), import('../../src/lib/server/session-notes'), import('../../src/lib/server/identity'), import('../../src/lib/server/rights'), import('../../src/lib/server/access-log')]); });
  afterAll(() => owner.end());
  beforeEach(async () => { await owner.query(`UPDATE operational.staff_holds SET released_at = now() WHERE released_at IS NULL`).catch(() => {}); });

  it('only for his own session, called off with a colleague named, not long ago, and only with the man\'s yes to notes', async () => {
    const { m, p, c, b } = await called(false); expect(await h.writeHandover(p.id, b, WORDS)).toEqual({ ok: false, reason: 'no_yes' }); await n.setNotesYes(m.id, true);
    for (const who of [m, c]) expect(await h.writeHandover(who.id, b, WORDS)).toEqual(none);
    for (const x of [await book(m, p, 'confirmed'), await book(m, p, 'declined'), await book(m, p, 'declined', c, '31 days')]) expect(await h.writeHandover(p.id, x, WORDS)).toEqual(none);
    expect(await h.writeHandover(p.id, b, ' ')).toEqual({ ok: false, reason: 'empty' }); expect(await h.writeHandover(p.id, b, 'x'.repeat(h.MOST + 1))).toEqual({ ok: false, reason: 'too_long' });
    expect(await h.writeHandover(p.id, b, WORDS)).toEqual({ ok: true }); expect(await h.writeHandover(p.id, b, WORDS), 'the answer got lost').toEqual({ ok: true }); expect(await h.writeHandover(p.id, b, 'other words')).toEqual({ ok: false, reason: 'written' });
    expect(await h.myHandovers(m.id)).toMatchObject([{ from: p.handle, to: c.handle, text: WORDS, state: 'new', booked: false }]); expect((await h.toWrite(p.id)).find((x) => x.booking === b)!.state).toBe('written');
  });
  it('the colleague learns nothing until the man, who booked him himself, passes it on in the words he saw', async () => {
    const { m, p, c, note } = await sent(), other = await man(), told = async () => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1`, [c.id])).rows.map((r) => r.text);
    expect(await h.passedToMe(c.id)).toEqual([]); expect(await h.openHandover(c.id, note)).toEqual(none); expect(await h.passOn(m.id, note, h.WORDING)).toEqual({ ok: false, reason: 'book_first' }); await book(m, c); expect(await h.passedToMe(c.id), 'a booking alone passes nothing on').toEqual([]); expect(await told()).toEqual([]);
    expect(await h.passOn(m.id, note, 'f'.repeat(64))).toEqual({ ok: false, reason: 'words_changed' }); expect(await h.passOn(other.id, note, h.WORDING)).toEqual(none); expect(await h.passOn(c.id, note, h.WORDING)).toEqual(none);
    expect(await h.passOn(m.id, note, h.WORDING)).toEqual({ ok: true }); expect(await h.passOn(m.id, note, h.WORDING)).toEqual({ ok: true }); expect(await h.passedToMe(c.id)).toMatchObject([{ id: note, man: m.handle, from: p.handle }]); await expect.poll(told).toEqual(['A man passed a note on to you.']);
    for (const who of [p, m, other, await pro()]) expect(await h.openHandover(who.id, note)).toEqual(none); expect(await h.openHandover(c.id, note)).toMatchObject({ ok: true, text: WORDS, man: m.handle, from: p.handle });
    expect((await access.accessLogFor(m.id)).filter((l) => l.what === 'session_note')).toMatchObject([{ role: 'expert' }]);
  });
  it('it closes when he stops it, when he takes back his yes to notes, when the booking goes, and when the colleague is not checked any more', async () => {
    const a = await passed(); expect(await h.stopPassing(a.c.id, a.note)).toBe(false); expect(await h.stopPassing(a.m.id, a.note)).toBe(true); expect(await h.stopPassing(a.m.id, a.note)).toBe(false); expect(await h.openHandover(a.c.id, a.note)).toEqual(none); expect(await h.passOn(a.m.id, a.note, h.WORDING), 'a stop stands').toEqual(none);
    const b = await passed(); await n.setNotesYes(b.m.id, false); expect(await h.openHandover(b.c.id, b.note)).toEqual(none); await n.setNotesYes(b.m.id, true); expect(await h.openHandover(b.c.id, b.note), 'a later yes opens nothing old').toEqual(none);
    const c = await passed(); await owner.query(`UPDATE operational.bookings SET status = 'cancelled' WHERE id = $1`, [c.his]); expect(await h.passedToMe(c.c.id)).toEqual([]); expect(await h.openHandover(c.c.id, c.note)).toEqual(none);
    const d = await passed(); await owner.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [d.c.id]); expect(await h.openHandover(d.c.id, d.note)).toEqual(none);
  });
  it('what he read never changes, and no word of it is in the row, the log or a notice', async () => {
    const { m, note } = await passed(), set = (sql: string) => owner.query(`UPDATE clinical.handover_notes SET ${sql} WHERE id = $1`, [note]);
    for (const sql of [`body_enc = '\\x00'`, 'to_ref = gen_random_uuid()', 'passed_at = NULL, passed_wording = NULL']) await expect(set(sql), sql).rejects.toThrow('handover_notes:');
    expect(((await owner.query(`SELECT body_enc FROM clinical.handover_notes WHERE id = $1`, [note])).rows[0].body_enc as Buffer).toString('latin1')).not.toContain('okapi');
    expect((await owner.query(`SELECT count(*)::int AS n FROM audit.log WHERE meta::text LIKE '%okapi%'`)).rows[0].n).toBe(0); expect((await owner.query(`SELECT count(*)::int AS n FROM operational.notifications WHERE text LIKE '%okapi%' OR (text LIKE '%pass%note%' AND text LIKE $1)`, [`%${m.handle}%`])).rows[0].n).toBe(0);
  });
  it('his download has it; his account takes it along; the professional who wrote it leaves it with him', async () => {
    const x = await passed(), y = await sent(); expect((await rights.exportData(x.m.id)).handoverNotesAboutYou).toMatchObject([{ text: WORDS, passedOn: 'passed' }]);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = ANY($1)`, [[x.m.id, y.p.id]]); await expect.poll(async () => { await rights.purgeDueDeletions(); return (await owner.query(`SELECT 1 FROM operational.accounts WHERE id = ANY($1)`, [[x.m.id, y.p.id]])).rowCount; }).toBe(0);
    expect((await owner.query(`SELECT 1 FROM clinical.handover_notes WHERE man_ref = $1`, [x.m.id])).rowCount).toBe(0); expect(await h.myHandovers(y.m.id)).toMatchObject([{ from: null, text: WORDS }]);
  });
});
