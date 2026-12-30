import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { lines, notify } from './notifications';
import { POST_FROM, POST_VISIBLE } from './post-access';
import { MODERATORS } from './reports';

/**
 * PR-31, PR-32, MD-16 (F227) — a professional asks to read what a post said before it was edited; a moderator reads it first, then sends it or says no.
 * `up_to` is read as text: a JS date drops the microseconds, and with them the last version. Never offered by a moderator, only answered. OPERATIONAL store, migration 0144. Both men's reasons are typed: encrypted here, and the sender's in the log.
 */
export const REASON = 300, DAYS = 7; // DAYS: how long he can read them. A stand-in: the operator sets it
const MOST = 3; // asks about one post by one man, whatever the answers
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const op = () => getPool('operational');
type Staff = { accountId: string; role: string };
export interface Version { body: string; at: string }
const words = (s: string) => { const w = s.trim(); return w && w.length <= REASON ? w : null; };
const EDITS = 'SELECT old_body, edited_at FROM operational.post_edits WHERE post_id = $1 AND ($2::timestamptz IS NULL OR edited_at <= $2) ORDER BY edited_at, id';
const versions = async (post: string, upTo: string | null): Promise<Version[]> => (await op().query(EDITS, [post, upTo])).rows.map((e) => ({ body: e.old_body, at: e.edited_at.toISOString() }));

/** the post he wants to ask about: one he can open himself, not his own, that was edited */
export async function askable(me: string, post: string): Promise<{ handle: string; body: string } | null> {
  if (!UUID.test(post)) return null;
  return (await op().query(`SELECT a.handle, p.body ${POST_FROM} WHERE p.id = $2 AND ${POST_VISIBLE} AND p.account_id <> $1 AND EXISTS (SELECT 1 FROM operational.post_edits e WHERE e.post_id = p.id)`, [me, post])).rows[0] ?? null;
}
export async function askForEdits(me: Staff, post: string, reason: string): Promise<'ok' | 'bad_request' | 'post' | 'already'> {
  const why = words(reason); if (!why || me.role !== 'expert') return 'bad_request';
  if (!(await askable(me.accountId, post))) return 'post';
  const r = await op().query(`INSERT INTO operational.edit_asks (account_id, post_id, reason_enc) SELECT $1, $2, $3 WHERE (SELECT count(*) FROM operational.edit_asks WHERE account_id = $1 AND post_id = $2) < ${MOST} ON CONFLICT DO NOTHING RETURNING id`, [me.accountId, post, encryptField(why)]);
  if (!r.rowCount) return 'already';
  await auditEvent(me.accountId, 'edits.asked', { askId: r.rows[0].id });
  return 'ok';
}

export interface MyAsk { id: string; post: string; handle: string; at: string; state: 'waiting' | 'sent' | 'refused' | 'over' | 'deleted'; note: string | null; until: string | null }
const STATE = `CASE WHEN p.deleted_at IS NOT NULL OR a.deletion_requested_at IS NOT NULL THEN 'deleted' WHEN q.outcome IS NULL THEN 'waiting' WHEN q.outcome = 'refused' THEN 'refused' WHEN q.ends_at <= now() THEN 'over' ELSE 'sent' END`;
export async function myAsks(me: string): Promise<MyAsk[]> {
  const { rows } = await op().query(`SELECT q.id, q.post_id, q.asked_at, q.note_enc, q.outcome, q.ends_at, a.handle, ${STATE} AS state FROM operational.edit_asks q JOIN operational.posts p ON p.id = q.post_id JOIN operational.accounts a ON a.id = p.account_id WHERE q.account_id = $1 ORDER BY q.asked_at DESC LIMIT 50`, [me]);
  return rows.map((r) => ({ id: r.id, post: r.post_id, handle: r.handle, at: r.asked_at.toISOString(), state: r.state, note: r.outcome === 'refused' ? decryptField(r.note_enc) : null, until: r.ends_at?.toISOString() ?? null }));
}
/** PR-32. Null once it is over, taken away, or the man deleted his post. `author` is for his own access log and never reaches the page. */
export async function sentToMe(me: string, id: string): Promise<{ author: string; handle: string; body: string; from: string | null; until: string; before: Version[] } | null> {
  if (!UUID.test(id)) return null;
  const r = (await op().query(`SELECT q.post_id, q.up_to::text AS up_to, q.ends_at, p.account_id, p.body, a.handle, b.handle AS "from" FROM operational.edit_asks q JOIN operational.posts p ON p.id = q.post_id JOIN operational.accounts a ON a.id = p.account_id LEFT JOIN operational.accounts b ON b.id = q.decided_by WHERE q.id = $1 AND q.account_id = $2 AND ${STATE} = 'sent'`, [id, me])).rows[0];
  return r ? { author: r.account_id, handle: r.handle, body: r.body, from: r.from, until: r.ends_at.toISOString(), before: await versions(r.post_id, r.up_to) } : null;
}

// ---- the moderator's side (MD-16). An ask counts only while he is still a verified professional and the post is still there
const OPEN = `FROM operational.edit_asks q JOIN operational.accounts w ON w.id = q.account_id AND w.role = 'expert' AND w.expert_status = 'verified' AND w.deletion_requested_at IS NULL
  JOIN operational.posts p ON p.id = q.post_id AND p.deleted_at IS NULL JOIN operational.accounts a ON a.id = p.account_id AND a.deletion_requested_at IS NULL WHERE q.outcome IS NULL`;
export async function openAsks(): Promise<{ id: string; by: string; at: string }[]> {
  return (await op().query(`SELECT q.id, w.handle AS by, q.asked_at ${OPEN} ORDER BY q.asked_at LIMIT 50`)).rows.map((r) => ({ id: r.id, by: r.by, at: r.asked_at.toISOString() }));
}
export async function oneAsk(me: Staff, id: string): Promise<{ author: string; id: string; by: string; reason: string; at: string; handle: string; body: string; before: Version[]; mine: boolean } | null> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  if (!UUID.test(id)) return null;
  const r = (await op().query(`SELECT q.post_id, q.reason_enc, q.asked_at, w.handle AS by, a.handle, p.account_id, p.body ${OPEN} AND q.id = $1`, [id])).rows[0];
  return r ? { author: r.account_id, id, by: r.by, reason: decryptField(r.reason_enc), at: r.asked_at.toISOString(), handle: r.handle, body: r.body, before: await versions(r.post_id, null), mine: r.account_id === me.accountId } : null;
}
/** `seen`: how many versions were on his screen. If the man edited again since, nothing is sent: he sends only what he read. */
export async function decideAsk(me: Staff, id: string, send: boolean, note: string, seen: number): Promise<'ok' | 'forbidden' | 'bad_request' | 'gone' | 'own' | 'changed'> {
  if (!MODERATORS.has(me.role)) return 'forbidden';
  const why = words(note); if (!why) return 'bad_request';
  const ask = await oneAsk(me, id); if (!ask) return 'gone';
  if (ask.mine) return 'own';
  if (send && (!ask.before.length || ask.before.length !== seen)) return 'changed';
  // the cut-off is the last version he read, to the microsecond: a later edit is not in it
  const r = (await op().query(`UPDATE operational.edit_asks q SET outcome = $2, decided_by = $3, decided_at = now(), note_enc = $4,
      up_to = CASE WHEN $2 = 'sent' THEN (SELECT e.edited_at FROM operational.post_edits e WHERE e.post_id = q.post_id ORDER BY e.edited_at, e.id OFFSET $5 LIMIT 1) END, ends_at = CASE WHEN $2 = 'sent' THEN now() + make_interval(days => ${DAYS}) END
    WHERE q.id = $1 AND q.outcome IS NULL RETURNING q.account_id`, [id, send ? 'sent' : 'refused', me.accountId, encryptField(why), Math.max(0, seen - 1)])).rows[0];
  if (!r) return 'gone';
  await auditEvent(me.accountId, send ? 'edits.sent' : 'edits.refused', { askId: id, ...(send ? { reason: why.slice(0, 200) } : {}) });
  void notify(r.account_id, 'System', lines.editsAnswered(), id, 'edits_answered');
  return 'ok';
}
/** s23, his own asks */
export async function askEditsExport(me: string) {
  return (await op().query('SELECT reason_enc, asked_at, outcome, decided_at, ends_at FROM operational.edit_asks WHERE account_id = $1 ORDER BY asked_at', [me])).rows.map((r) => ({ why: decryptField(r.reason_enc), askedAt: r.asked_at, answer: r.outcome, answeredAt: r.decided_at, until: r.ends_at }));
}
