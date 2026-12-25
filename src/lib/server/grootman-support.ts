import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { onBreak } from './grootman-break';
import { recordStaffRead } from './staff-read';
import { myNotes, sendNote } from './contact';
import { isGrootman } from './grootman-rules';

/**
 * F175 (GM-43) — the coordinator's support talks with each grootman (admins, for now the founders). OPERATIONAL store. The notes
 * are about him, never about his men; he gets them in his data copy. Support is offered: a missed day changes nothing for him.
 */
type Admin = { accountId: string; role: string };
const admins = (a: Admin) => { if (a.role !== 'admin') throw new Error('forbidden'); };
const TODAY = `(now() AT TIME ZONE 'Africa/Johannesburg')::date`;
/** SQL: this account walks with a man now */
const WALKS = (id: string) => `EXISTS (SELECT 1 FROM operational.mentorship w WHERE w.grootman_id = ${id} AND w.status = 'active')`;
export const AHEAD_DAYS = 180;

/** SQL: he wrote to the team as a grootman, or asked to talk (GM-26), and nobody answered yet */
const ASKED = (id: string) => `EXISTS (SELECT 1 FROM operational.contact_notes c WHERE c.account_id = ${id} AND c.topic = 'grootman' AND c.answered_at IS NULL)`;
export interface Supported { asked: boolean; grootman: string; men: number; onBreak: boolean; last: { on: string; by: string | null; note: string | null; noteLost: boolean } | null; next: string | null; state: 'overdue' | 'due' | 'planned' | 'unplanned' }
/** Late first, then today, then those with nothing planned: nobody is forgotten because nobody planned for him. */
export async function supportList(admin: Admin): Promise<Supported[]> {
  admins(admin);
  const { rows } = await getPool('operational').query(
    `SELECT a.id, a.handle, ${onBreak('a.id')} AS away, ${ASKED('a.id')} AS asked, (SELECT count(*)::int FROM operational.mentorship m WHERE m.grootman_id = a.id AND m.status = 'active') AS men,
            t.talked_on::text, t.note_enc, t.by, n.next_on::text,
            CASE WHEN n.next_on IS NULL THEN 'unplanned' WHEN n.next_on < ${TODAY} THEN 'overdue' WHEN n.next_on = ${TODAY} THEN 'due' ELSE 'planned' END AS state
       FROM operational.accounts a
       LEFT JOIN LATERAL (SELECT next_on FROM operational.grootman_support s WHERE s.grootman_id = a.id ORDER BY s.captured_at DESC, s.id LIMIT 1) n ON true
       LEFT JOIN LATERAL (SELECT s.talked_on, s.note_enc, b.handle AS by FROM operational.grootman_support s LEFT JOIN operational.accounts b ON b.id = s.by_id
                           WHERE s.grootman_id = a.id AND s.talked_on IS NOT NULL ORDER BY s.talked_on DESC, s.captured_at DESC LIMIT 1) t ON true
      WHERE a.deletion_requested_at IS NULL AND ${WALKS('a.id')}
      ORDER BY ${ASKED('a.id')} DESC, array_position(ARRAY['overdue', 'due', 'unplanned', 'planned'], CASE WHEN n.next_on IS NULL THEN 'unplanned' WHEN n.next_on < ${TODAY} THEN 'overdue' WHEN n.next_on = ${TODAY} THEN 'due' ELSE 'planned' END), n.next_on, t.talked_on NULLS FIRST, lower(a.handle)
      LIMIT 500`);
  await recordStaffRead(admin, rows.map((r) => r.id), 'grootman_support');
  return rows.map((r) => {
    let note: string | null = null, noteLost = false;
    if (r.note_enc) try { note = decryptField(r.note_enc); } catch { noteLost = true; } // one unreadable note never hides the list
    return { asked: r.asked, grootman: r.handle, men: r.men, onBreak: r.away, last: r.talked_on ? { on: r.talked_on, by: r.by, note, noteLost } : null, next: r.next_on, state: r.state };
  });
}

/** Days are YYYY-MM-DD. `talkedOn` null: only plan the next one. A new line replaces the day that was planned. */
export async function logSupport(admin: Admin, handle: string, e: { talkedOn: string | null; note: string | null; nextOn: string | null }): Promise<{ ok: true } | { ok: false; reason: 'not_grootman' | 'bad_day' | 'empty' }> {
  admins(admin);
  if (!e.talkedOn && !e.nextOn) return { ok: false, reason: 'empty' };
  const op = getPool('operational'), who = (await op.query(`SELECT a.id FROM operational.accounts a WHERE lower(a.handle) = lower($1) AND ${WALKS('a.id')}`, [handle])).rows[0]?.id as string | undefined;
  if (!who) return { ok: false, reason: 'not_grootman' };
  const r = await op.query(
    `INSERT INTO operational.grootman_support (grootman_id, by_id, talked_on, note_enc, next_on)
     SELECT $1, $2, $3::date, $4, $5::date WHERE ($3::date IS NULL OR $3::date BETWEEN ${TODAY} - ${AHEAD_DAYS} AND ${TODAY}) AND ($5::date IS NULL OR $5::date BETWEEN ${TODAY} AND ${TODAY} + ${AHEAD_DAYS})`,
    [who, admin.accountId, e.talkedOn, e.talkedOn && e.note ? encryptField(e.note) : null, e.nextOn]);
  if (!r.rowCount) return { ok: false, reason: 'bad_day' };
  await auditEvent(admin.accountId, 'grootman.support_logged', { accountId: who, talked: !!e.talkedOn }); // never the note
  return { ok: true };
}

/**
 * F241 (GM-26) — after a hard moment he may ask to talk, with one press. It is a message to the team with these fixed words, so nothing about
 * his man goes along, the team's desk shows it first, the answer comes to him, and he can take it back. "Not now" is never written down.
 */
export const TALK = 'That was heavy. I want to talk it through.';
/** since when he waits for that talk; null: he has not asked, or he was answered */
export const talkAsked = async (me: string): Promise<string | null> => (await myNotes(me)).find((n) => n.topic === 'grootman' && n.words === TALK && !n.answer)?.at ?? null;
export async function askTalk(me: string, ref: string): Promise<'ok' | 'not_grootman' | 'too_many'> {
  if (!(await isGrootman(me))) return 'not_grootman';
  if (await talkAsked(me)) return 'ok'; // he waits already: once is enough
  return (await sendNote(me, { ref, topic: 'grootman', words: TALK })).ok ? 'ok' : 'too_many';
}

/** s23: what was written about him */
export async function supportExport(me: string): Promise<{ talkedOn: string | null; note: string | null; next: string | null }[]> {
  return (await getPool('operational').query('SELECT talked_on::text, note_enc, next_on::text FROM operational.grootman_support WHERE grootman_id = $1 ORDER BY captured_at', [me])).rows
    .map((r) => ({ talkedOn: r.talked_on, note: r.note_enc ? decryptField(r.note_enc) : null, next: r.next_on }));
}
