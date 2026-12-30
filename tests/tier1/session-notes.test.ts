import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F352 (PR-26, PR-28, PR-29, PR-30) — session notes. Tier 1, real database, synthetic words only. The guarantees:
 *  - no note without the man's own yes, and only by the verified professional of a session that has begun;
 *  - a signed note never changes, also not by the database's own user; a correction follows it;
 *  - each opening is logged first and stands in the man's access log; his no closes the notes to the professional at once, for good;
 *  - the man reads a note only once he was given it, can say it is wrong, and gets an answer; nobody else reads one;
 *  - no word in a raw row, the log or a notice; his download has what he was given; his account takes them all along.
 */
const HAVE_DB = ['OPERATIONAL', 'AUDIT', 'OWNER', 'CLINICAL'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 session-notes SKIPPED: database not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('session notes (Tier 1)', () => {
  let n: typeof import('../../src/lib/server/session-notes'), id: typeof import('../../src/lib/server/identity'), rights: typeof import('../../src/lib/server/rights'), guard: typeof import('../../src/lib/server/decrypt-guard'), access: typeof import('../../src/lib/server/access-log'), owner: pg.Pool;
  type Who = { id: string; handle: string };
  const WORDS = 'zebra-synthetic-words', none = { ok: false, reason: 'none' };
  const man = async (): Promise<Who> => { const handle = 'N_' + randomBytes(5).toString('hex'), r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!r.ok) throw new Error('signup failed'); return { id: r.accountId, handle }; };
  const pro = async (): Promise<Who> => { const p = await man(); await owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]); return p; };
  const book = async (m: Who, p: Who, when = '-2 hours', status = 'confirmed') => (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Mon', '09:00', now() + $3::interval, $4) RETURNING id`, [m.id, p.id, when, status])).rows[0].id as string;
  const save = (p: Who, b: string, sign = false, seen = '', words = WORDS) => n.saveNote(p.id, b, { form: 'first', texts: [words, '', 'second box'], sign, seen });
  const pair = async (yes = true) => { const m = await man(), p = await pro(); if (yes) await n.setNotesYes(m.id, true); return { m, p, b: await book(m, p) }; };
  const signed = async () => { const x = await pair(); expect((await save(x.p, x.b, true)).ok).toBe(true); return x; };
  const given = async () => { const x = await signed(), ref = (await n.myNotes(x.m.id))[0].ref; expect(await n.askForNotes(x.m.id, ref)).toEqual({ ok: true }); const ask = (await n.notesDesk(x.p.id)).asks[0]; expect(await n.giveNotes(x.p.id, ask.id)).toEqual({ ok: true }); return { ...x, note: (await n.myNotes(x.m.id))[0].notes[0] }; };
  beforeAll(async () => { owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 3 }); [n, id, rights, guard, access] = await Promise.all([import('../../src/lib/server/session-notes'), import('../../src/lib/server/identity'), import('../../src/lib/server/rights'), import('../../src/lib/server/decrypt-guard'), import('../../src/lib/server/access-log')]); });
  afterAll(() => owner.end());
  beforeEach(async () => { await owner.query(`UPDATE operational.staff_holds SET released_at = now() WHERE released_at IS NULL`).catch(() => {}); });

  it('no yes, no note; then a draft that can change, and only on the words he was looking at', async () => {
    const { m, p, b } = await pair(false); expect((await n.noteDoor(p.id, b))!.state).toBe('no_yes'); expect(await save(p, b)).toEqual({ ok: false, reason: 'no_yes' });
    await n.setNotesYes(m.id, true); expect((await n.noteDoor(p.id, b))!.state).toBe('none'); expect(await save(p, b, false, '', '  ')).toMatchObject({ ok: true }); // the other box has words
    const first = (await n.openNote(p.id, b)); expect(first.ok && first.note.parts.map((x) => x.text).filter(Boolean)).toEqual(['second box']);
    expect(await save(p, b)).toEqual({ ok: false, reason: 'moved' }); const seen = first.ok ? first.note.savedAt : ''; const two = await save(p, b, false, seen); expect(two.ok).toBe(true); expect(await save(p, b, true, seen), 'an old window').toEqual({ ok: false, reason: 'moved' });
    expect((await save(p, b, true, two.ok ? two.savedAt : '')).ok).toBe(true); expect((await n.noteDoor(p.id, b))!.state).toBe('signed'); expect(await save(p, b, false, two.ok ? two.savedAt : '')).toEqual({ ok: false, reason: 'moved' });
    expect(await n.saveNote(p.id, await book(m, p), { form: 'first', texts: ['', ' '], sign: true, seen: '' })).toEqual({ ok: false, reason: 'empty' }); expect(await save(p, await book(m, p), true, '', 'x'.repeat(n.MOST.part + 1))).toEqual({ ok: false, reason: 'too_long' });
  });
  it('only his own session, begun and confirmed, while he is verified', async () => {
    const { m, p } = await pair(), other = await pro();
    for (const [when, status] of [['2 days', 'confirmed'], ['-2 hours', 'requested'], ['-2 hours', 'cancelled']] as const) { const b = await book(m, p, when, status); expect(await n.noteDoor(p.id, b), `${when} ${status}`).toBeNull(); expect(await save(p, b)).toEqual(none); }
    const b = await book(m, p); expect(await save(other, b)).toEqual(none); expect((await save(p, b, true)).ok).toBe(true); expect(await n.openNote(other.id, b)).toEqual(none); expect(await n.openNote(m.id, b)).toEqual(none); expect(await n.takeOut(other.id, [b])).toEqual(none);
    await owner.query(`UPDATE operational.bookings SET not_met_at = now() WHERE id = $1`, [b]); expect((await n.openNote(p.id, b)).ok, 'a note that is there stays reachable').toBe(true); expect((await n.notesDesk(p.id)).sessions.map((s) => s.id)).toContain(b);
    await owner.query(`UPDATE operational.accounts SET expert_status = 'suspended' WHERE id = $1`, [p.id]).catch(async () => owner.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [p.id])); expect(await n.openNote(p.id, b)).toEqual(none);
  });
  it('a signed note never changes, not even by hand in the database; a correction follows it', async () => {
    const { m, p, b } = await signed(); await expect(owner.query(`UPDATE clinical.session_notes SET body_enc = '\\x00' WHERE booking_ref = $1`, [b])).rejects.toThrow('never changes'); await expect(owner.query(`UPDATE clinical.session_notes SET man_ref = $2 WHERE booking_ref = $1`, [b, p.id])).rejects.toThrow();
    expect((await n.addToNote(p.id, b, 'a correction')).ok).toBe(true); const o = await n.openNote(p.id, b); expect(o.ok && o.note.parts[0].text).toBe(WORDS); expect(o.ok && o.note.later.map((l) => l.parts[0].text)).toEqual(['a correction']);
    expect((await n.myNotes(m.id))[0]).toMatchObject({ signed: 1, notes: [] });
  });
  it('each opening is logged before the words, the man sees it, and nothing written about it holds a word', async () => {
    const { m, p, b } = await signed(); expect((await access.accessLogFor(m.id)).filter((l) => l.what === 'session_note')).toHaveLength(0); expect((await n.openNote(p.id, b)).ok).toBe(true);
    expect((await access.accessLogFor(m.id)).filter((l) => l.what === 'session_note')).toMatchObject([{ role: 'expert' }]);
    const raw = (await owner.query(`SELECT body_enc FROM clinical.session_notes WHERE booking_ref = $1`, [b])).rows[0].body_enc as Buffer; expect(raw.toString('latin1')).not.toContain('zebra');
    expect((await owner.query(`SELECT count(*)::int AS n FROM audit.log WHERE meta::text LIKE '%zebra%'`)).rows[0].n).toBe(0); expect((await owner.query(`SELECT count(*)::int AS n FROM operational.notifications WHERE text LIKE '%zebra%' OR (account_id = $1 AND text LIKE $2)`, [p.id, `%${m.handle}%`])).rows[0].n).toBe(0);
  });
  it('too many men in a short time: opening waits, and his help requests are not touched', async () => {
    const { p, b } = await signed(), { perWindow } = guard.decryptRate(); const { auditEvent } = await import('../../src/lib/server/audit'); for (let i = 0; i < perWindow; i++) await auditEvent(p.id, 'note.decrypt', { accountId: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}` });
    expect(await n.openNote(p.id, b)).toEqual({ ok: false, reason: 'paused' }); expect(await guard.isHeld(p.id)).toBe(false);
  });
  it('his no closes them to the professional at once, and a later yes does not open the old ones; he can still be given them', async () => {
    const { m, p, b } = await signed(); await n.setNotesYes(m.id, false); expect((await n.noteDoor(p.id, b))!.state).toBe('closed'); expect(await n.openNote(p.id, b)).toEqual(none); expect(await n.takeOut(p.id, [b])).toEqual(none); expect(await n.addToNote(p.id, b, 'x')).toEqual({ ok: false, reason: 'no_yes' });
    expect(await save(p, await book(m, p))).toEqual({ ok: false, reason: 'no_yes' }); await n.setNotesYes(m.id, true); expect((await n.noteDoor(p.id, b))!.state).toBe('closed'); const next = await book(m, p); expect((await save(p, next, true)).ok).toBe(true); expect((await n.openNote(p.id, next)).ok).toBe(true);
    await n.setNotesYes(m.id, false); await n.askForNotes(m.id, (await n.myNotes(m.id))[0].ref); const ask = (await n.notesDesk(p.id)).asks[0]; expect((await n.askDoor(p.id, ask.id))!.open).toBe(false); expect(await n.giveNotes(p.id, ask.id)).toEqual({ ok: true }); expect((await n.myNotes(m.id))[0].notes).toHaveLength(2);
  });
  it('he asks once at a time, is given what is signed, never a draft, and both sides are told without a word of it', async () => {
    const { m, p, b } = await signed(), draft = await book(m, p); await save(p, draft); const ref = (await n.myNotes(m.id))[0].ref, other = await man(); expect(await n.askForNotes(other.id, ref)).toEqual(none);
    expect(await n.askForNotes(m.id, ref)).toEqual({ ok: true }); expect(await n.askForNotes(m.id, ref)).toEqual({ ok: false, reason: 'asked' }); const ask = (await n.notesDesk(p.id)).asks[0]; expect(ask).toMatchObject({ handle: m.handle, kind: 'copy' }); expect(await n.askDoor(p.id, ask.id)).toMatchObject({ drafts: 1, open: true });
    expect(await n.giveNotes(other.id, ask.id)).toEqual(none); expect(await n.giveNotes(p.id, ask.id)).toEqual({ ok: true }); expect(await n.giveNotes(p.id, ask.id)).toEqual(none);
    const mine = (await n.myNotes(m.id))[0]; expect(mine).toMatchObject({ pro: p.handle, signed: 1, draft: true, asked: null }); expect(mine.notes.map((x) => x.note.parts[0].text)).toEqual([WORDS]); expect(await n.askForNotes(m.id, ref), 'nothing new to give').toEqual(none);
    await expect.poll(async () => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1`, [m.id])).rows.map((r) => r.text)).toContain('There is an answer to what you asked for. Look under your bookings.'); expect(b).toBeTruthy();
  });
  it('a note he says is wrong: corrected by a note he gets too, or kept with his words beside it', async () => {
    const { m, p, b, note } = await given(); expect(await n.sayWrong((await man()).id, note.id, 'not mine')).toEqual(none); expect(await n.sayWrong(m.id, note.id, ' ')).toEqual({ ok: false, reason: 'empty' });
    expect(await n.sayWrong(m.id, note.id, 'wrong day')).toEqual({ ok: true }); expect(await n.sayWrong(m.id, note.id, 'again')).toEqual({ ok: false, reason: 'asked' }); let ask = (await n.notesDesk(p.id)).asks[0]; expect(ask.kind).toBe('fix'); expect(await n.giveNotes(p.id, ask.id)).toEqual(none);
    expect(await n.openFix(p.id, ask.id)).toMatchObject({ ok: true, said: 'wrong day' }); expect(await n.answerFix(p.id, ask.id, 'amended', 'it was Tuesday')).toEqual({ ok: true }); expect((await n.myNotes(m.id))[0].notes[0].note.later.map((l) => l.parts[0].text)).toEqual(['it was Tuesday']);
    await n.sayWrong(m.id, note.id, 'I said it differently'); ask = (await n.notesDesk(p.id)).asks[0]; expect(await n.answerFix(p.id, ask.id, 'kept', 'this is what I heard')).toEqual({ ok: true }); expect(await n.answerFix(p.id, ask.id, 'kept', 'twice')).toEqual(none);
    const o = await n.openNote(p.id, b); expect(o.ok && o.note.statements).toMatchObject([{ said: 'I said it differently', answer: 'this is what I heard' }]); expect((await n.myNotes(m.id))[0].notes[0].note.statements).toHaveLength(1);
  });
  it('F485, F486: the notices lead to the page; when the professional leaves, the men who asked are told, and nobody is asked who can\'t answer', async () => {
    const { m, p } = await signed(), ref = (await n.myNotes(m.id))[0].ref, admin = await man(), rr = await import('../../src/lib/server/role-removal'), { listNotifications } = await import('../../src/lib/server/notifications');
    const led = async (who: Who) => (await listNotifications(who.id)).map((x) => [x.why, x.href]);
    await owner.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = $1`, [admin.id]);
    expect((await n.myNotes(m.id))[0].here).toBe(true); expect(await n.askForNotes(m.id, ref)).toEqual({ ok: true }); await expect.poll(() => led(p)).toContainEqual(['notesAsked', '/expert/notes']);
    const x = await given(); await expect.poll(() => led(x.m)).toContainEqual(['notesAnswered', '/bookings/notes']);
    for (const who of [p, x.p]) expect(await rr.takeRoleAway({ accountId: admin.id, role: 'admin' }, who.id, 'expert', 'synthetic')).toEqual({ ok: true });
    await expect.poll(() => led(m)).toContainEqual(['notesLeft', '/bookings/notes']); expect((await n.myNotes(m.id))[0]).toMatchObject({ here: false, pro: p.handle });
    expect(await n.sayWrong(x.m.id, x.note.id, 'wrong day')).toEqual({ ok: false, reason: 'left' }); expect((await led(x.m)).map(([w]) => w), 'he had asked nothing that waits').not.toContain('notesLeft');
    const y = await signed(); expect(await rr.takeRoleAway({ accountId: admin.id, role: 'admin' }, y.p.id, 'expert', 'synthetic')).toEqual({ ok: true }); expect(await n.askForNotes(y.m.id, (await n.myNotes(y.m.id))[0].ref)).toEqual({ ok: false, reason: 'left' });
  });
  it('a copy for his own records: signed notes only, logged by number, all or nothing', async () => {
    const { m, p, b } = await signed(), draft = await book(m, p); await save(p, draft); expect(await n.takeOut(p.id, [b, draft])).toEqual(none); expect(await n.takeOut(p.id, [])).toEqual(none);
    const t = await n.takeOut(p.id, [b]); expect(t.ok && t.notes).toMatchObject([{ man: m.handle, addedLater: [], hisStatements: [] }]); expect((await owner.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'note.exported'`, [p.id])).rows).toMatchObject([{ meta: { notes: 1 } }]);
  });
  it('his download has what he was given; his account takes every note along; a professional who goes leaves the signed ones to the man', async () => {
    const x = await given(), draft = await book(x.m, x.p); await save(x.p, draft); const out = JSON.stringify((await rights.exportData(x.m.id)).notesAboutYou); expect(out).toContain(WORDS); expect(out).toContain('"draftBeingWritten":true');
    const y = await signed(); expect(JSON.stringify((await rights.exportData(y.m.id)).notesAboutYou)).not.toContain(WORDS); await n.askForNotes(y.m.id, (await n.myNotes(y.m.id))[0].ref);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = ANY($1)`, [[x.m.id, y.p.id]]); await expect.poll(async () => { await rights.purgeDueDeletions(); return (await owner.query(`SELECT 1 FROM operational.accounts WHERE id = ANY($1)`, [[x.m.id, y.p.id]])).rowCount; }).toBe(0);
    expect((await owner.query(`SELECT 1 FROM clinical.session_notes WHERE man_ref = $1 UNION ALL SELECT 1 FROM clinical.note_asks WHERE man_ref = $1`, [x.m.id])).rowCount).toBe(0); expect((await n.myNotes(y.m.id))[0]).toMatchObject({ pro: null, asked: null, notes: [{ note: { given: true } }] });
  });
});
