import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F168 (MD-03, MD-18) — a moderator's shift and the note he leaves. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 shifts SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('shifts', () => {
  let s: typeof import('../../src/lib/server/shifts'), owner: pg.Client;
  beforeAll(async () => {
    s = await import('../../src/lib/server/shifts');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });
  const account = async (role: string) => { const handle = 'sh_' + randomBytes(4).toString('hex');
    return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  const events = async (id: string) => (await owner.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 ORDER BY id`, [id])).rows;

  it('starts once however often it is pressed; the next one sees him on, then his note; the log never holds the words', async () => {
    const a = await account('moderator'), b = await account('moderator');
    expect((await s.shiftNow(a.id)).since).toBeNull();
    await Promise.all([s.startShift(a.id), s.startShift(a.id)]); const since = (await s.shiftNow(a.id)).since; expect(since).toBeTruthy();
    expect((await s.shiftNow(b.id)).others).toContain(a.handle); expect((await s.shiftNow(a.id)).others).not.toContain(a.handle);
    expect(await s.endShift(a.id, '  Two rally requests are old.  ')).toEqual({ ok: true });
    const next = await s.shiftNow(b.id); expect(next.others).not.toContain(a.handle); expect(next.notes[0]).toMatchObject({ by: a.handle, text: 'Two rally requests are old.' });
    expect(await s.endShift(a.id, 'again')).toEqual({ ok: false, reason: 'not_on' });
    expect((await owner.query('SELECT note_enc FROM operational.staff_shifts WHERE account_id = $1', [a.id])).rows[0].note_enc.toString('latin1')).not.toContain('rally');
    expect(await events(a.id)).toEqual([{ event_type: 'shift.started', meta: {} }, { event_type: 'shift.ended', meta: { note: true } }]);
    expect(await s.shiftsExport(a.id)).toEqual([{ from: since, to: expect.any(String), note: 'Two rally requests are old.', breakUntil: null, howYouWere: null, reasons: {} }]); expect(await s.shiftsExport(b.id)).toEqual([]);
  });

  it("a note with a man's name is refused and his shift stays on; a colleague's name is fine; too long is refused", async () => {
    const a = await account('moderator'), man = await account('member'), mate = await account('moderator'); await s.startShift(a.id);
    for (const note of [`Watch ${man.handle}.`, `see @${man.handle.toUpperCase()}, please`, `(${man.handle})`]) expect(await s.endShift(a.id, note), note).toEqual({ ok: false, reason: 'names_a_man', word: man.handle });
    expect(await s.endShift(a.id, 'x'.repeat(s.NOTE_MOST + 1))).toEqual({ ok: false, reason: 'too_long' });
    expect((await s.shiftNow(a.id)).since).toBeTruthy();
    expect(await s.endShift(a.id, `Ask ${mate.handle}.`)).toEqual({ ok: true });
  });

  it('a forgotten shift counts as over, and he can start a new one; an empty note leaves nothing', async () => {
    const a = await account('moderator'), b = await account('moderator'); await s.startShift(a.id);
    await owner.query(`UPDATE operational.staff_shifts SET started_at = now() - interval '13 hours' WHERE account_id = $1`, [a.id]);
    expect((await s.shiftNow(a.id)).since).toBeNull(); expect((await s.shiftNow(b.id)).others).not.toContain(a.handle);
    await s.startShift(a.id); expect((await s.shiftNow(a.id)).since).toBeTruthy(); expect(await s.endShift(a.id, '   ')).toEqual({ ok: true });
    const mine = await s.shiftsExport(a.id); expect(mine).toHaveLength(2); expect(Date.parse(mine[0].to!) - Date.parse(mine[0].from)).toBe(s.LONGEST_HOURS * 3_600_000); expect(mine[1].note).toBeNull();
  });

  it('says whether a professional is on call, and names nobody', async () => {
    const a = await account('moderator'), e = await account('expert'); await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [e.id]);
    await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)`, [e.id]);
    const p = await s.shiftNow(a.id); expect(p.proOnCall).toBe(true); expect(JSON.stringify(p)).not.toContain(e.handle);
  });
});
