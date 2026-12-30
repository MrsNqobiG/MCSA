import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import cfg from '../../../config/session-notes.v0.json';
import { auditEvent } from './audit';
import { open, seal } from './crypto';
import { getPool } from './db';
import { beforeDecrypt } from './decrypt-guard';
import { hasConsent, recordConsent } from './identity';
import { lines, notify } from './notifications';

/**
 * F352 — PR-26 session notes, PR-28 a copy for his own practice records, PR-29 a man asks for his notes, PR-30 a man says one is wrong.
 * The operator: "Only that professional sees them, and the man on request."
 *  - A note is about one confirmed session that has begun, and needs the man's own yes first ('session_notes').
 *  - A draft can change. A signed note never does (the database holds it, 0174): a correction is a note of its own that follows it.
 *  - The professional's every opening goes through the decryption guard, which logs it first, and the man sees it in his access log.
 *  - He takes his yes back: nothing new is written, and what is here is closed to the professional, also if he says yes again later (F139).
 *    What he may read himself does not depend on it.
 *  - No moderator or admin has a page that reads one. No word of a note reaches a log or a notice.
 * NOT built: how long one is kept, when an answer is due, and holding a note back from the man ⟦LAWYER-UNSIGNED⟧.
 */
const BODY = 'session.note', ASK = 'session.note.ask';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const FORMS = cfg.forms, MOST = { part: cfg.maxLetters, ask: cfg.maxAskLetters }, PAGE = cfg.page;
export type FormName = keyof typeof FORMS;
export interface Part { label: string; text: string }
interface Row { id: string; man_ref: string; pro_ref: string; booking_ref: string; follows: string | null; body_enc: Buffer; started_at: Date; saved_at: Date; signed_at: Date | null; released_at: Date | null }
interface AskRow { id: string; man_ref: string; pro_ref: string; kind: 'copy' | 'fix'; note_ref: string | null; words_enc: Buffer | null; asked_at: Date; closed_at: Date | null; outcome: 'released' | 'amended' | 'kept' | null; answer_enc: Buffer | null }
const op = () => getPool('operational'), cl = () => getPool('clinical');
const parts = (r: Row): Part[] => JSON.parse(open(BODY, r.id, r.body_enc)) as Part[];
const tidy = (t: unknown) => String(t ?? '').replace(/\r\n/g, '\n').trim();

const STAYS = `(role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL)`;
const verified = async (pro: string) => Boolean((await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND ${STAYS}`, [pro])).rowCount);
/** Per man: may a professional open what was written at that time? His yes stands, he is still here, and he has not said no since. */
export async function agreed(men: string[]): Promise<(man: string, writtenAt: Date | null) => boolean> {
  const { rows } = await op().query(
    `SELECT a.id, (SELECT max(c.captured_at) FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'session_notes' AND NOT c.granted) AS no
       FROM operational.accounts a WHERE a.id = ANY($1::uuid[]) AND a.deletion_requested_at IS NULL
        AND (SELECT c.granted FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'session_notes' ORDER BY c.id DESC LIMIT 1)`, [men]);
  const no = new Map(rows.map((r) => [r.id as string, r.no as Date | null]));
  return (man, at) => { const n = no.get(man); return n !== undefined && (n === null || at === null || at > n); };
}
interface Session { id: string; man: string; handle: string; at: Date }
const HELD = `b.status = 'confirmed' AND b.not_met_at IS NULL AND b.starts_at <= now()`;
const FROM = `SELECT b.id, b.member_account_id::text AS man, a.handle, b.starts_at AS at FROM operational.bookings b JOIN operational.accounts a ON a.id = b.member_account_id`;
const session = async (pro: string, booking: string): Promise<Session | null> => (!UUID.test(booking) || !(await verified(pro)) ? null
  // a session he later said did not happen keeps the note that is already there
  : ((await op().query(`${FROM} WHERE b.id = $1 AND b.expert_account_id = $2 AND (${HELD} OR $3)`, [booking, pro, (await rowsOf(pro, booking)).length > 0])).rows[0] ?? null));
const rowsOf = async (pro: string, booking: string): Promise<Row[]> => (await cl().query(`SELECT * FROM clinical.session_notes WHERE booking_ref = $1 AND pro_ref = $2 ORDER BY follows NULLS FIRST, started_at, id`, [booking, pro])).rows;

export type NoteState = 'none' | 'draft' | 'signed' | 'no_yes' | 'closed';
const stateOf = (yes: boolean, may: boolean, n: Pick<Row, 'signed_at'> | undefined): NoteState => (!n ? (yes ? 'none' : 'no_yes') : !may ? 'closed' : n.signed_at ? 'signed' : 'draft');

/** His page: who asked for something, then his sessions, newest first, a page at a time. No word of a note. */
export async function notesDesk(pro: string, page = 0): Promise<{ asks: { id: string; handle: string; kind: 'copy' | 'fix'; askedAt: Date }[]; sessions: (Omit<Session, 'man'> & { state: NoteState })[]; men: string[]; total: number }> {
  if (!(await verified(pro))) return { asks: [], sessions: [], men: [], total: 0 };
  const written = (await cl().query(`SELECT booking_ref FROM clinical.session_notes WHERE pro_ref = $1 AND follows IS NULL`, [pro])).rows.map((r) => r.booking_ref);
  const [list, count, asks] = await Promise.all([
    op().query(`${FROM} WHERE b.expert_account_id = $1 AND (${HELD} OR b.id = ANY($4::uuid[])) ORDER BY b.starts_at DESC, b.id LIMIT $2 OFFSET $3`, [pro, PAGE, page * PAGE, written]),
    op().query(`SELECT count(*)::int AS n FROM operational.bookings b WHERE b.expert_account_id = $1 AND (${HELD} OR b.id = ANY($2::uuid[]))`, [pro, written]),
    cl().query(`SELECT id, man_ref, kind, asked_at FROM clinical.note_asks WHERE pro_ref = $1 AND closed_at IS NULL ORDER BY asked_at, id`, [pro])]);
  const s = list.rows as Session[], notes = new Map((await cl().query(`SELECT booking_ref, started_at, signed_at FROM clinical.session_notes WHERE pro_ref = $1 AND follows IS NULL AND booking_ref = ANY($2::uuid[])`, [pro, s.map((x) => x.id)])).rows.map((r) => [r.booking_ref as string, r as Row]));
  const names = new Map((await op().query(`SELECT id::text, handle FROM operational.accounts WHERE id = ANY($1::uuid[])`, [asks.rows.map((a) => a.man_ref)])).rows.map((r) => [r.id as string, r.handle as string]));
  const may = await agreed([...new Set(s.map((x) => x.man))]);
  return { asks: asks.rows.map((a) => ({ id: a.id, handle: names.get(a.man_ref) ?? 'A man who has left', kind: a.kind, askedAt: a.asked_at })), men: [...new Set([...s.map((x) => x.man), ...asks.rows.map((a) => a.man_ref as string)])],
    sessions: s.map(({ man, ...x }) => { const n = notes.get(x.id); return { ...x, state: stateOf(may(man, null), n ? may(man, n.started_at) : true, n) }; }), total: count.rows[0].n };
}

/** One session, before anything is opened. */
export async function noteDoor(pro: string, booking: string): Promise<{ handle: string; at: Date; state: NoteState; man: string } | null> {
  const s = await session(pro, booking); if (!s) return null;
  const [n] = await rowsOf(pro, booking), may = await agreed([s.man]);
  return { handle: s.handle, at: s.at, man: s.man, state: stateOf(may(s.man, null), n ? may(s.man, n.started_at) : true, n) };
}

type Closed = { ok: false; reason: 'none' | 'held' | 'lockdown' | 'paused' | 'try_later' };
async function counted(pro: string, man: string): Promise<{ ok: true } | Closed> {
  const d = await beforeDecrypt({ accountId: pro, role: 'expert' }, { kind: 'note', subject: man });
  return d.ok ? { ok: true } : { ok: false, reason: d.held ? 'held' : d.lockdown ? 'lockdown' : d.paused ? 'paused' : 'try_later' };
}
export interface Statement { said: string; at: Date; answer: string | null }
export interface OpenNote { parts: Part[]; savedAt: string; signedAt: Date | null; given: boolean; later: { parts: Part[]; at: Date }[]; statements: Statement[] }
const whole = async (rows: Row[]): Promise<OpenNote> => {
  const [n, ...later] = rows, kept = (await cl().query(`SELECT * FROM clinical.note_asks WHERE note_ref = $1 AND outcome = 'kept' ORDER BY asked_at`, [n.id])).rows as AskRow[];
  return { parts: parts(n), savedAt: n.saved_at.toISOString(), signedAt: n.signed_at, given: n.released_at !== null, later: later.map((l) => ({ parts: parts(l), at: l.signed_at! })),
    statements: kept.map((a) => ({ said: open(ASK, a.id, a.words_enc!), at: a.asked_at, answer: a.answer_enc ? open(ASK, `${a.id}:answer`, a.answer_enc) : null })) };
};
/** He opens his own note: counted and logged before a word is shown. */
export async function openNote(pro: string, booking: string): Promise<{ ok: true; note: OpenNote } | Closed> {
  const door = await noteDoor(pro, booking); if (!door || (door.state !== 'draft' && door.state !== 'signed')) return { ok: false, reason: 'none' };
  const c = await counted(pro, door.man); if (!c.ok) return c;
  const again = await noteDoor(pro, booking); if (!again || again.state === 'closed') return { ok: false, reason: 'none' }; // he may have said no while it was being logged
  return { ok: true, note: await whole(await rowsOf(pro, booking)) };
}

export type SaveResult = { ok: true; savedAt: string } | { ok: false; reason: 'none' | 'no_yes' | 'empty' | 'too_long' | 'moved' };
/** A draft, saved or signed. `seen`: the saved time on his screen, '' for a new one; another window's newer words are never written over. */
export async function saveNote(pro: string, booking: string, input: { form: FormName; texts: string[]; sign: boolean; seen: string }): Promise<SaveResult> {
  const labels = FORMS[input.form]?.parts; if (!labels) return { ok: false, reason: 'none' };
  const body = labels.map((label, i) => ({ label, text: tidy(input.texts[i]) }));
  if (!body.some((p) => p.text)) return { ok: false, reason: 'empty' }; if (body.some((p) => p.text.length > MOST.part)) return { ok: false, reason: 'too_long' };
  const door = await noteDoor(pro, booking); if (!door) return { ok: false, reason: 'none' };
  if (door.state === 'no_yes' || door.state === 'closed') return { ok: false, reason: 'no_yes' }; if (door.state === 'signed') return { ok: false, reason: 'moved' };
  const signed = input.sign ? new Date() : null, now = signed ?? new Date();
  const [old] = await rowsOf(pro, booking); if ((old?.saved_at.toISOString() ?? '') !== input.seen) return { ok: false, reason: 'moved' };
  const id = old?.id ?? randomUUID(), sealed = seal(BODY, id, JSON.stringify(body));
  if (old) { if (!(await cl().query(`UPDATE clinical.session_notes SET body_enc = $3, saved_at = $4, signed_at = $5 WHERE id = $1 AND pro_ref = $2 AND signed_at IS NULL AND date_trunc('milliseconds', saved_at) = $6::timestamptz`, [id, pro, sealed, now, signed, input.seen])).rowCount) return { ok: false, reason: 'moved' }; }
  else if (!(await cl().query(`INSERT INTO clinical.session_notes (id, man_ref, pro_ref, booking_ref, body_enc, started_at, saved_at, signed_at) VALUES ($1, $2, $3, $4, $5, $6, $6, $7) ON CONFLICT DO NOTHING`, [id, door.man, pro, booking, sealed, now, signed])).rowCount) return { ok: false, reason: 'moved' };
  if (signed) await auditEvent(pro, 'note.signed', { noteId: id });
  return { ok: true, savedAt: now.toISOString() };
}

/** A signed note is corrected or added to by a note that follows it. If the man has the note, he has this too. */
export async function addToNote(pro: string, booking: string, text: string): Promise<SaveResult> {
  const t = tidy(text); if (!t) return { ok: false, reason: 'empty' }; if (t.length > MOST.part) return { ok: false, reason: 'too_long' };
  const door = await noteDoor(pro, booking); if (!door) return { ok: false, reason: 'none' }; if (door.state === 'closed' || door.state === 'no_yes') return { ok: false, reason: 'no_yes' }; if (door.state !== 'signed') return { ok: false, reason: 'moved' };
  const [n] = await rowsOf(pro, booking), at = await follow(cl(), n, t); await auditEvent(pro, 'note.amended', { noteId: n.id }); return { ok: true, savedAt: at };
}
async function follow(q: Pick<pg.PoolClient, 'query'>, n: Row, text: string): Promise<string> {
  const id = randomUUID(), now = new Date();
  await q.query(`INSERT INTO clinical.session_notes (id, man_ref, pro_ref, booking_ref, follows, body_enc, started_at, saved_at, signed_at, released_at) SELECT $1, man_ref, pro_ref, booking_ref, id, $3, $4, $4, $4, CASE WHEN released_at IS NOT NULL THEN $4::timestamptz END FROM clinical.session_notes WHERE id = $2`,
    [id, n.id, seal(BODY, id, JSON.stringify([{ label: cfg.amendment, text }])), now]);
  return now.toISOString();
}

/** PR-29, PR-30: what one man asked. His words about a wrong note are opened like a note. */
const askRow = async (pro: string, id: string): Promise<AskRow | null> => (UUID.test(id) && (await verified(pro)) ? ((await cl().query(`SELECT * FROM clinical.note_asks WHERE id = $1 AND pro_ref = $2 AND closed_at IS NULL`, [id, pro])).rows[0] ?? null) : null);
export async function askDoor(pro: string, id: string): Promise<{ handle: string; man: string; kind: 'copy' | 'fix'; askedAt: Date; notes: { booking: string; at: Date }[]; drafts: number; open: boolean } | null> {
  const a = await askRow(pro, id); if (!a) return null;
  const rows = (await cl().query(`SELECT * FROM clinical.session_notes WHERE pro_ref = $1 AND man_ref = $2 AND follows IS NULL AND ($3::uuid IS NULL OR id = $3) ORDER BY started_at`, [pro, a.man_ref, a.note_ref])).rows as Row[];
  const at = new Map((await op().query(`SELECT id::text, starts_at FROM operational.bookings WHERE id = ANY($1::uuid[])`, [rows.map((r) => r.booking_ref)])).rows.map((r) => [r.id as string, r.starts_at as Date])), may = await agreed([a.man_ref]);
  return { handle: (await op().query(`SELECT handle FROM operational.accounts WHERE id = $1`, [a.man_ref])).rows[0]?.handle ?? 'A man who has left', man: a.man_ref, kind: a.kind, askedAt: a.asked_at,
    notes: rows.filter((r) => r.signed_at).map((r) => ({ booking: r.booking_ref, at: at.get(r.booking_ref) ?? r.signed_at! })), drafts: rows.filter((r) => !r.signed_at).length, open: rows.some((r) => may(a.man_ref, r.started_at)) };
}
/** He gives the man every signed note about him. It needs no opening, so it works also after the man took his yes back. */
export async function giveNotes(pro: string, id: string): Promise<{ ok: true } | { ok: false; reason: 'none' }> {
  const a = await askRow(pro, id); if (a?.kind !== 'copy') return { ok: false, reason: 'none' };
  const done = await inOne(async (q) => {
    if (!(await q.query(`UPDATE clinical.note_asks SET closed_at = now(), outcome = 'released' WHERE id = $1 AND closed_at IS NULL`, [id])).rowCount) return false;
    await q.query(`UPDATE clinical.session_notes SET released_at = now() WHERE pro_ref = $1 AND man_ref = $2 AND signed_at IS NOT NULL AND released_at IS NULL`, [pro, a.man_ref]); return true; });
  if (!done) return { ok: false, reason: 'none' };
  await auditEvent(pro, 'note.released', { askId: id }); void notify(a.man_ref, 'System', lines.notesAnswered(), null, 'notesAnswered'); return { ok: true };
}
export async function openFix(pro: string, id: string): Promise<{ ok: true; said: string; note: OpenNote } | Closed> {
  const a = await askRow(pro, id); if (a?.kind !== 'fix') return { ok: false, reason: 'none' };
  const n = (await cl().query(`SELECT * FROM clinical.session_notes WHERE id = $1`, [a.note_ref])).rows[0] as Row | undefined; if (!n) return { ok: false, reason: 'none' };
  const c = await counted(pro, a.man_ref); if (!c.ok) return c; if (!(await agreed([a.man_ref]))(a.man_ref, n.started_at)) return { ok: false, reason: 'none' };
  return { ok: true, said: open(ASK, a.id, a.words_enc!), note: await whole(await rowsOf(pro, n.booking_ref)) };
}
/** Corrected by a note that follows, or kept as it is with the man's own words beside it from then on. Either way he is told, and reads the answer. */
export async function answerFix(pro: string, id: string, how: 'amended' | 'kept', text: string): Promise<{ ok: true } | { ok: false; reason: 'none' | 'empty' | 'too_long' }> {
  const t = tidy(text); if (!t) return { ok: false, reason: 'empty' }; if (t.length > MOST.part) return { ok: false, reason: 'too_long' };
  const a = await askRow(pro, id); if (a?.kind !== 'fix') return { ok: false, reason: 'none' };
  const done = await inOne(async (q) => {
    if (!(await q.query(`UPDATE clinical.note_asks SET closed_at = now(), outcome = $2, answer_enc = $3 WHERE id = $1 AND closed_at IS NULL`, [id, how, how === 'kept' ? seal(ASK, `${id}:answer`, t) : null])).rowCount) return false;
    if (how === 'amended') await follow(q, { id: a.note_ref! } as Row, t); return true; });
  if (!done) return { ok: false, reason: 'none' };
  await auditEvent(pro, 'note.fix_answered', { askId: id, how }); void notify(a.man_ref, 'System', lines.notesAnswered(), null, 'notesAnswered'); return { ok: true };
}
async function inOne<T>(work: (q: pg.PoolClient) => Promise<T>): Promise<T> {
  const q = await cl().connect();
  try { await q.query('BEGIN'); const r = await work(q); await q.query('COMMIT'); return r; } catch (e) { await q.query('ROLLBACK').catch(() => {}); throw e; } finally { q.release(); }
}

/** PR-28: signed notes he picked, as text or as data for his own practice records. Each man is counted and logged first; one "no" and nothing leaves. */
export async function takeOut(pro: string, bookings: string[]): Promise<{ ok: true; notes: { man: string; session: string; signedAt: string; parts: Part[]; addedLater: { at: string; parts: Part[] }[]; hisStatements: { said: string; answer: string | null }[] }[] } | Closed> {
  const picked = [...new Set(bookings)].slice(0, PAGE), out = [], doors = [];
  for (const b of picked) { const d = await noteDoor(pro, b); if (d?.state !== 'signed') return { ok: false, reason: 'none' }; doors.push({ b, ...d }); }
  if (!doors.length) return { ok: false, reason: 'none' };
  for (const man of new Set(doors.map((d) => d.man))) { const c = await counted(pro, man); if (!c.ok) return c; }
  if ((await Promise.all(doors.map((d) => noteDoor(pro, d.b)))).some((d) => d?.state !== 'signed')) return { ok: false, reason: 'none' }; // he may have said no while it was being logged
  for (const d of doors) { const n = await whole(await rowsOf(pro, d.b)); out.push({ man: d.handle, session: d.at.toISOString(), signedAt: n.signedAt!.toISOString(), parts: n.parts, addedLater: n.later.map((l) => ({ at: l.at.toISOString(), parts: l.parts })), hisStatements: n.statements.map(({ said, answer }) => ({ said, answer })) }); }
  await auditEvent(pro, 'note.exported', { notes: doors.length }); return { ok: true, notes: out };
}

// ---- the man's side ----
export const notesYes = (man: string) => hasConsent(man, 'session_notes');
export const setNotesYes = (man: string, yes: boolean) => recordConsent(man, 'session_notes', yes);
export interface MyNotes { ref: string; pro: string | null; /** F486: a checked professional who is staying: only then can anybody answer him */ here: boolean; signed: number; draft: boolean; asked: Date | null; notes: { id: string; at: Date; note: OpenNote; fixAsked: boolean }[] }
/** What is kept about him, by professional: that notes exist, and the words of those he was given. */
export async function myNotes(man: string): Promise<MyNotes[]> {
  const rows = (await cl().query(`SELECT * FROM clinical.session_notes WHERE man_ref = $1 ORDER BY started_at, id`, [man])).rows as Row[], asks = (await cl().query(`SELECT * FROM clinical.note_asks WHERE man_ref = $1 AND closed_at IS NULL`, [man])).rows as AskRow[];
  const names = new Map((await op().query(`SELECT id::text, handle, ${STAYS} AS here FROM operational.accounts WHERE id = ANY($1::uuid[])`, [rows.map((r) => r.pro_ref)])).rows.map((r) => [r.id as string, r as { handle: string; here: boolean }])), out: MyNotes[] = [];
  for (const pro of new Set(rows.map((r) => r.pro_ref))) {
    const his = rows.filter((r) => r.pro_ref === pro), roots = his.filter((r) => !r.follows), given = roots.filter((r) => r.released_at);
    out.push({ ref: roots[0].id, pro: names.get(pro)?.handle ?? null, here: names.get(pro)?.here ?? false, signed: roots.filter((r) => r.signed_at).length, draft: roots.some((r) => !r.signed_at), asked: asks.find((a) => a.pro_ref === pro && a.kind === 'copy')?.asked_at ?? null,
      notes: await Promise.all(given.map(async (r) => ({ id: r.id, at: r.started_at, note: await whole([r, ...his.filter((x) => x.follows === r.id && x.released_at)]), fixAsked: asks.some((a) => a.note_ref === r.id) }))) });
  }
  return out;
}
/** `ref` is one of his notes by that professional; no account id ever reaches his page. 'left': there is nobody to answer (F486). */
export async function askForNotes(man: string, ref: string): Promise<{ ok: true } | { ok: false; reason: 'none' | 'asked' | 'left' }> {
  const n = UUID.test(ref) ? (await cl().query(`SELECT pro_ref FROM clinical.session_notes n WHERE id = $1 AND man_ref = $2 AND EXISTS (SELECT 1 FROM clinical.session_notes s WHERE s.man_ref = n.man_ref AND s.pro_ref = n.pro_ref AND s.signed_at IS NOT NULL AND s.released_at IS NULL)`, [ref, man])).rows[0] : null;
  if (!n) return { ok: false, reason: 'none' }; if (!(await verified(n.pro_ref))) return { ok: false, reason: 'left' };
  const id = randomUUID(); if (!(await cl().query(`INSERT INTO clinical.note_asks (id, man_ref, pro_ref, kind) VALUES ($1, $2, $3, 'copy') ON CONFLICT DO NOTHING`, [id, man, n.pro_ref])).rowCount) return { ok: false, reason: 'asked' };
  await auditEvent(man, 'note.asked', { askId: id }); void notify(n.pro_ref, 'System', lines.notesAsked(), null, 'notesAsked'); return { ok: true };
}
export async function sayWrong(man: string, noteId: string, words: string): Promise<{ ok: true } | { ok: false; reason: 'none' | 'asked' | 'left' | 'empty' | 'too_long' }> {
  const t = tidy(words); if (!t) return { ok: false, reason: 'empty' }; if (t.length > MOST.ask) return { ok: false, reason: 'too_long' };
  const n = UUID.test(noteId) ? (await cl().query(`SELECT pro_ref FROM clinical.session_notes WHERE id = $1 AND man_ref = $2 AND follows IS NULL AND released_at IS NOT NULL`, [noteId, man])).rows[0] : null;
  if (!n) return { ok: false, reason: 'none' }; if (!(await verified(n.pro_ref))) return { ok: false, reason: 'left' };
  const id = randomUUID(); if (!(await cl().query(`INSERT INTO clinical.note_asks (id, man_ref, pro_ref, kind, note_ref, words_enc) VALUES ($1, $2, $3, 'fix', $4, $5) ON CONFLICT DO NOTHING`, [id, man, n.pro_ref, noteId, seal(ASK, id, t)])).rowCount) return { ok: false, reason: 'asked' };
  await auditEvent(man, 'note.asked', { askId: id }); void notify(n.pro_ref, 'System', lines.notesAsked(), null, 'notesAsked'); return { ok: true };
}
/** s23: that notes exist and when; the words of those he was given; and what he asked. */
export async function notesAboutHim(man: string) {
  const asks = (await cl().query(`SELECT * FROM clinical.note_asks WHERE man_ref = $1 ORDER BY asked_at`, [man])).rows as AskRow[];
  return { yes: await notesYes(man), byProfessional: (await myNotes(man)).map((p) => ({ professional: p.pro, signedNotes: p.signed, draftBeingWritten: p.draft, notesYouWereGiven: p.notes.map((n) => ({ at: n.at, ...n.note })) })),
    whatYouAsked: asks.map((a) => ({ asked: a.kind === 'copy' ? 'for your notes' : 'to correct a note', at: a.asked_at, yourWords: a.words_enc ? open(ASK, a.id, a.words_enc) : null, answeredAt: a.closed_at, answer: a.answer_enc ? open(ASK, `${a.id}:answer`, a.answer_enc) : a.outcome })) };
}
/** s24: his account goes, and every note about him with it. A professional's goes: his unsigned drafts go, and the signed ones open to the man they are about. */
export async function forgetNotes(id: string): Promise<void> {
  await cl().query(`DELETE FROM clinical.note_asks WHERE man_ref = $1`, [id]); await cl().query(`DELETE FROM clinical.session_notes WHERE man_ref = $1 OR (pro_ref = $1 AND signed_at IS NULL)`, [id]);
  await cl().query(`UPDATE clinical.note_asks SET closed_at = now(), outcome = CASE kind WHEN 'copy' THEN 'released' ELSE 'kept' END WHERE pro_ref = $1 AND closed_at IS NULL`, [id]); await cl().query(`UPDATE clinical.session_notes SET released_at = now() WHERE pro_ref = $1 AND released_at IS NULL`, [id]);
}
