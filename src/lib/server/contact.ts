import { randomUUID } from 'node:crypto';
import { getPool } from './db';
import { auditEvent } from './audit';
import { canSeal, mustOpen, openOrLost, openOrSay, seal, wouldOpen } from './crypto';
import { notify, lines, storeLine } from './notifications';
import { recordStaffRead } from './staff-read';
import type { Topic } from '$lib/contact-topics';

/** F38 (ST-27): he writes to the team, an admin answers, and he reads it in the app: we hold no email or number. OPERATIONAL store, encrypted. */
const MAX_OPEN = 5; // stand-in, for the operator

export async function sendNote(me: string, n: { ref: string; topic: Topic; words: string }): Promise<{ ok: true } | { ok: false; reason: 'too_many' }> {
  const client = await getPool('operational').connect();
  let id: string | undefined;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', ['contact:' + me]);
    if (!(await client.query('SELECT 1 FROM operational.contact_notes WHERE account_id = $1 AND client_ref = $2', [me, n.ref])).rowCount) {
      // L942: a note we lost can't be answered, so it never uses up a place of his
      if ((await client.query('SELECT id, body_enc FROM operational.contact_notes WHERE account_id = $1 AND answered_at IS NULL', [me])).rows.filter((r) => wouldOpen('contact.note.body', r.id, r.body_enc)).length >= MAX_OPEN) {
        await client.query('ROLLBACK');
        return { ok: false, reason: 'too_many' };
      }
      id = randomUUID(); // chosen here so his words are sealed to this row
      await client.query('INSERT INTO operational.contact_notes (id, account_id, client_ref, topic, body_enc) VALUES ($5, $1, $2, $3, $4)', [me, n.ref, n.topic, seal('contact.note.body', id, n.words), id]);
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  if (id) await auditEvent(me, 'contact.sent', { noteId: id }); // never the topic or the words
  return { ok: true };
}

export interface Note { id: string; ref: string; topic: Topic; words: string; at: string; answer: string | null; answeredAt: string | null; lost: boolean; forGood: boolean }
const said = (r: { id: string; body_enc: Buffer }) => { const w = openOrLost('contact.note.body', r.id, r.body_enc); return { words: w.text, lost: w.lost, forGood: w.forGood }; };
export async function myNotes(me: string, most: number | null = 50): Promise<Note[]> {
  const { rows } = await getPool('operational').query('SELECT id, client_ref, topic, body_enc, answer_enc, captured_at, answered_at FROM operational.contact_notes WHERE account_id = $1 ORDER BY captured_at DESC LIMIT $2', [me, most]);
  return rows.map((r) => ({ id: r.id, ref: r.client_ref, topic: r.topic, ...said(r), at: r.captured_at.toISOString(), answer: r.answer_enc ? openOrSay('contact.note.answer', r.id, r.answer_enc) : null, answeredAt: r.answered_at?.toISOString() ?? null }));
}
/** his own, answered or not: gone for good. By its id, or by the phone's reference when no answer said it had arrived. */
export async function deleteNote(me: string, by: { id?: string; ref?: string }): Promise<boolean> {
  const r = await getPool('operational').query('DELETE FROM operational.contact_notes WHERE account_id = $1 AND (id = $2 OR client_ref = $3) RETURNING id', [me, by.id ?? null, by.ref ?? null]);
  if (r.rowCount) await auditEvent(me, 'contact.deleted', { noteId: r.rows[0].id });
  return r.rowCount === 1;
}

const OPEN = `FROM operational.contact_notes c JOIN operational.accounts a ON a.id = c.account_id WHERE c.answered_at IS NULL AND a.deletion_requested_at IS NULL`;
/** How many a person can still do something about: a note we lost, whose man knows it, is left out until its words open again. */
export async function contactWaiting(): Promise<number> {
  const op = getPool('operational'), ids = (await op.query(`SELECT c.id ${OPEN}`)).rows.map((r) => r.id as string);
  const told = [...(await toldOf(ids).catch(() => new Set<string>()))]; // not known: count them all
  const lost = told.length ? (await op.query('SELECT id, body_enc FROM operational.contact_notes WHERE id = ANY($1::uuid[])', [told])).rows.filter((r) => !wouldOpen('contact.note.body', r.id, r.body_enc)).length : 0;
  return ids.length - lost;
}
const DESK = 50, PAGE = 200;
export interface DeskNote { id: string; from: string; topic: Topic; words: string; at: string }
/**
 * The desk, oldest first. Each man sees in his own log that staff read it. L942: notes that do not open stand apart, so they
 * never fill the desk; the man is told of one by tellLost(), and his own log says the words were not read. Those not told yet come first.
 * Read on, a page at a time, until the desk is full: lost notes stay unanswered for good and must never hide a newer one that opens.
 * `more`: some who were not told are not shown.
 */
export async function contactDesk(admin: { accountId: string; role: string }, page = PAGE): Promise<{ notes: DeskNote[]; lost: (Omit<DeskNote, 'words'> & { told: boolean })[]; more: boolean }> {
  const notes: (DeskNote & { who: string })[] = [], unread: (Omit<DeskNote, 'words'> & { who: string })[] = [];
  for (let after = ['-infinity', '00000000-0000-0000-0000-000000000000'], full = false; !full; ) {
    const { rows } = await getPool('operational').query(`SELECT c.id, c.account_id, a.handle, c.topic, c.body_enc, c.captured_at, c.captured_at::text AS place ${OPEN} AND (c.captured_at, c.id) > ($1::timestamptz, $2::uuid) ORDER BY c.captured_at, c.id LIMIT $3`, [...after, page]);
    for (const r of rows) {
      if (notes.length === DESK) break;
      const w = openOrLost('contact.note.body', r.id, r.body_enc), n = { id: r.id as string, who: r.account_id as string, from: r.handle as string, topic: r.topic as Topic, at: (r.captured_at as Date).toISOString() };
      if (!w.lost) notes.push({ ...n, words: w.text }); else unread.push(n);
      after = [r.place, r.id];
    }
    full = notes.length === DESK || rows.length < page;
  }
  const told = await toldOf(unread.map((n) => n.id)).catch(() => new Set<string>()); // not known: he may be told twice, never not at all
  const lost = [...unread.filter((n) => !told.has(n.id)), ...unread.filter((n) => told.has(n.id))].slice(0, DESK);
  await recordStaffRead(admin, notes.map((n) => n.who), 'contact_note');
  await recordStaffRead(admin, lost.map((n) => n.who), 'contact_note_lost');
  const seen = <T extends { who: string }>({ who: _w, ...n }: T) => n;
  return { notes: notes.map(seen), lost: lost.map((n) => ({ ...seen(n), told: told.has(n.id) })), more: unread.length - told.size > DESK };
}
const toldOf = async (ids: string[]): Promise<Set<string>> => new Set(ids.length ? (await getPool('audit').query(`SELECT meta->>'noteId' AS id FROM audit.log WHERE event_type = 'contact.lost_told' AND meta->>'noteId' = ANY($1::text[])`, [ids])).rows.map((r) => r.id) : []);
/**
 * He is told once, in the app, that his words were lost on our side and that he can write again. The note stays: a key that comes back opens it.
 * Not on a server with no key: there every note looks lost, and he could not write again.
 * All on one connection, so presses at the same moment never wait for each other's: a second press waits for the lock, then finds him told.
 */
export async function tellLost(admin: string, id: string): Promise<boolean> {
  if (!canSeal()) throw new Error('no field key on this server');
  const turn = await getPool('operational').connect(), lock = ['contact-lost:' + id.toLowerCase()];
  let broken: Error | undefined;
  try {
    await turn.query('SELECT pg_advisory_lock(hashtextextended($1, 0))', lock);
    const note = (await turn.query('SELECT id, account_id, body_enc FROM operational.contact_notes WHERE id = $1 AND answered_at IS NULL', [id])).rows[0];
    if (!note || wouldOpen('contact.note.body', note.id, note.body_enc) || (await toldOf([note.id]).catch(() => new Set())).has(note.id)) return false;
    await storeLine(note.account_id, 'System', lines.contactLost(), null, 'contact', null, turn); // first, and it throws: "told" is only written down once the line is stored
    await auditEvent(admin, 'contact.lost_told', { noteId: note.id });
    return true;
  } finally { await turn.query('SELECT pg_advisory_unlock(hashtextextended($1, 0))', lock).catch((e: Error) => { broken = e; }); turn.release(broken); } // not unlocked: the connection goes, and the lock with it
}
/** one answer, by a person; false: answered already, or he took it back */
export async function answerNote(admin: string, id: string, words: string): Promise<boolean> {
  const note = (await getPool('operational').query('SELECT id, body_enc FROM operational.contact_notes WHERE id = $1 AND answered_at IS NULL', [id])).rows[0];
  if (!note) return false;
  mustOpen('contact.note.body', note.id, note.body_enc); // nobody answers words he could not read
  const r = await getPool('operational').query('UPDATE operational.contact_notes SET answer_enc = $2, answered_by = $3, answered_at = now() WHERE id = $1 AND answered_at IS NULL RETURNING account_id', [id, seal('contact.note.answer', id.toLowerCase(), words), admin]);
  if (!r.rowCount) return false;
  await auditEvent(admin, 'contact.answered', { noteId: id });
  void notify(r.rows[0].account_id, 'System', lines.contact(), null, 'contact').catch(() => {});
  return true;
}
