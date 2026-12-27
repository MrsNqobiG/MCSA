import { tellSoon } from './moderator-alerts';
import type { PoolClient } from 'pg';
import editMinutes from '../../../config/one-post.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify, roomForLine } from './notifications';
import { notifyAllowed } from './room-prefs';
import { MODERATORS } from './reports';
import { drop, takenByOther } from './moderation-holds';
import { readRuling, writeNotices } from './notices';
import { mayLandOnHim } from './leave-distress';
import { withReviewQueue } from './heavy-words';

/**
 * F196 (MD-04, MD-07, MJ-09) — a room's own fixed rules: a post with a web link, or with a phrase its moderator listed, WAITS for a person.
 * A rule never removes a post and never does anything to a man (operator, 24 Oct). OPERATIONAL store, enforcement only: nothing here knows about
 * the distress check, which runs on a held post exactly as on any other. No AI, no score: the two tests below are the whole of it.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type HoldKind = 'link' | 'scam_word' | 'burst'; // 'burst': a moderator held it with others like it (spam-burst.ts)
export interface AutoRules { links: boolean; words: string[] }
type Staff = { accountId: string; role: string };

const LINK = /https?:\/\/\S|\bwww\.\S|\b[a-z0-9][a-z0-9-]{0,62}\.(?:co\.za|org\.za|com|org|net|info|xyz|link|shop|online|site|app|io|me|ly)\b/i;
const plain = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
const inWord = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);
export function whyHeld(rules: AutoRules, body: string): HoldKind | null {
  if (rules.links && LINK.test(body)) return 'link';
  const t = plain(body);
  for (const w of rules.words) for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) if (!inWord(t[i - 1]) && !inWord(t[i + w.length])) return 'scam_word';
  return null;
}

export async function autoRules(roomId: string): Promise<AutoRules> {
  return (await getPool('operational').query(`SELECT links, words FROM operational.room_auto_rules WHERE room_id = $1`, [roomId])).rows[0] ?? { links: false, words: [] };
}
/** Only for a room a moderator holds, by that moderator or an admin: never a private Fireside or a crew. */
export async function setAutoRules(staff: Staff, roomId: string, r: AutoRules): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'bad_words' }> {
  const words = [...new Set(r.words.map(plain).filter(Boolean))];
  if (words.length > 50 || words.some((w) => w.length < 3 || w.length > 60)) return { ok: false, reason: 'bad_words' };
  const done = await getPool('operational').query(
    `INSERT INTO operational.room_auto_rules (room_id, links, words, updated_by)
       SELECT r.id, $2, $3, a.id FROM operational.rooms r JOIN operational.accounts a ON a.id = $4
        WHERE r.id = $1 AND r.tier NOT IN ('private', 'crew') AND r.held_by IS NOT NULL AND (a.role = 'admin' OR (a.role = 'moderator' AND r.held_by = a.id))
     ON CONFLICT (room_id) DO UPDATE SET links = EXCLUDED.links, words = EXCLUDED.words, updated_by = EXCLUDED.updated_by, updated_at = now(), captured_at = now()`,
    [roomId, r.links, words, staff.accountId]);
  if (!done.rowCount) return { ok: false, reason: 'forbidden' };
  await auditEvent(staff.accountId, 'room.auto_rules_set', { links: r.links, words: words.length }); // how many, never which
  return { ok: true };
}

/** An edit the rule catches: the post waits again. Inside the edit's own transaction, so the new words are never up for a moment. */
export async function holdAgain(client: PoolClient, postId: string, kind: HoldKind): Promise<void> {
  await client.query(`INSERT INTO operational.post_holds (post_id, kind) VALUES ($1, $2) ON CONFLICT (post_id) WHERE state = 'waiting' DO UPDATE SET kind = CASE WHEN post_holds.burst_id IS NULL THEN EXCLUDED.kind ELSE post_holds.kind END`, [postId, kind]);
  await client.query(`UPDATE operational.posts SET hidden = true WHERE id = $1`, [postId]);
}
export const tellHeld = (accountId: string, postId: string): Promise<unknown> => { tellSoon('held', [accountId]); return notify(accountId, 'System', lines.postHeld(), postId, 'held_post').catch(() => {}); }; // L979
/** the kind it waits for, or null: also for a post he sends a second time after a lost answer */
export async function waitsFor(postId: string): Promise<HoldKind | null> {
  return (await getPool('operational').query(`SELECT kind FROM operational.post_holds WHERE post_id = $1 AND state = 'waiting'`, [postId])).rows[0]?.kind ?? null;
}

/** M5.1: a reply tells the author of the post it answers: handle and room, never the words. For a held reply, only once others can read it. */
export async function tellAuthor(postId: string): Promise<void> {
  const p = (await getPool('operational').query(
    `SELECT p.account_id, c.account_id AS by, a.handle AS replier, r.id AS room_id, r.name AS room, r.sensitive
       FROM operational.posts c JOIN operational.posts p ON p.id = c.parent_id JOIN operational.accounts a ON a.id = c.account_id JOIN operational.rooms r ON r.id = p.room_id
      WHERE c.id = $1 AND NOT c.hidden AND c.deleted_at IS NULL`, [postId])).rows[0];
  if (p && p.account_id !== p.by && (await notifyAllowed(p.account_id, p.room_id))) // L607: his "Notify me"
    await notify(p.account_id, 'Mentions', lines.reply(p.replier, roomForLine({ id: p.room_id, name: p.room, sensitive: p.sensitive })), postId, 'your_post', p.by);
}

export interface MyHeld { postId: string; kind: HoldKind; room: string; reply: boolean; words: string; at: string; canEdit: boolean }
/** MJ-09: his own posts that wait. Nobody else's, and never who will decide. */
export async function myHeld(accountId: string): Promise<MyHeld[]> {
  const { rows } = await getPool('operational').query(
    `SELECT p.id, h.kind, r.name AS room, p.parent_id IS NOT NULL AS reply, p.body, h.held_at, p.created_at + make_interval(mins => $2) > now() AS can_edit FROM operational.post_holds h JOIN operational.posts p ON p.id = h.post_id JOIN operational.rooms r ON r.id = p.room_id
      WHERE p.account_id = $1 AND h.state = 'waiting' AND p.deleted_at IS NULL ORDER BY h.held_at DESC LIMIT 50`, [accountId, editMinutes.editWindowMinutes]);
  return rows.map((r) => ({ postId: r.id, kind: r.kind, room: r.room, reply: r.reply, words: r.body, at: r.held_at.toISOString(), canEdit: r.can_edit }));
}

export interface HeldPost { /** L978: the review queue has it */ care: boolean; id: string; postId: string; author: string; handle: string; room: string; kind: HoldKind; reply: boolean; words: string; answers: string | null; at: string; seen: string; until: string | null }
const WAITS = `h.state = 'waiting' AND p.deleted_at IS NULL AND a.deletion_requested_at IS NULL`;
const HELD_FROM = `operational.post_holds h JOIN operational.posts p ON p.id = h.post_id JOIN operational.accounts a ON a.id = p.account_id JOIN operational.rooms r ON r.id = p.room_id`;
const TAKEN = `LEFT JOIN operational.moderation_holds k ON k.hold_id = h.id AND k.until_at > now()`;
const SEEN = `COALESCE(p.edited_at::text, '')`;
/** MD-07: the ones this moderator may decide, longest waiting first, and how many of his own wait for somebody else. */
export async function heldPosts(me: Staff): Promise<{ items: HeldPost[]; more: number; own: number; taken: { id: string; until: string }[] }> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT h.id, h.post_id, h.kind, h.held_at, p.account_id, a.handle, r.name AS room, p.body, p.parent_id IS NOT NULL AS reply, ${SEEN} AS seen,
            (SELECT t.body FROM operational.posts t WHERE t.id = p.parent_id AND NOT t.hidden AND t.deleted_at IS NULL) AS answers, k.until_at
       FROM ${HELD_FROM} ${TAKEN} WHERE ${WAITS} AND p.account_id <> $1 AND (k.account_id IS NULL OR k.account_id = $1) ORDER BY h.held_at LIMIT 50`, [me.accountId]);
  const taken = (await op.query(`SELECT h.id, k.until_at FROM ${HELD_FROM} ${TAKEN} WHERE ${WAITS} AND p.account_id <> $1 AND k.account_id <> $1 ORDER BY h.held_at`, [me.accountId])).rows.map((r) => ({ id: r.id, until: r.until_at.toISOString() })); // L839: that it is taken, never by whom
  const n = (await op.query(`SELECT count(*) FILTER (WHERE p.account_id <> $1)::int AS others, count(*) FILTER (WHERE p.account_id = $1)::int AS own FROM ${HELD_FROM} WHERE ${WAITS}`, [me.accountId])).rows[0];
  const has = await withReviewQueue(rows.map((r) => r.post_id)).catch(() => new Set<string>()); // L978: if it can't tell, the press is checked anyway
  return {
    items: rows.map((r) => ({ care: has.has(r.post_id), id: r.id, postId: r.post_id, author: r.account_id, handle: r.handle, room: r.room, kind: r.kind, reply: r.reply, words: r.body, answers: r.answers, at: r.held_at.toISOString(), seen: r.seen, until: r.until_at?.toISOString() ?? null })),
    more: Math.max(0, n.others - rows.length - taken.length), own: n.own, taken
  };
}

export const waitingCount = async (): Promise<number> => (await getPool('operational').query(`SELECT count(*)::int AS n FROM ${HELD_FROM} WHERE ${WAITS}`)).rows[0].n;

/** A person lets it through, or removes it with a rule. `seen`: the version he read; words changed since then are read again first. `already`: men told in this same go. */
export async function decideHeld(me: Staff, holdId: string, decision: 'approved' | 'removed', seen: string, ruling: { rule: string; toHim?: string } = { rule: '' }, already = new Set<string>()):
  Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'bad_request' | 'gone' | 'own' | 'changed' | 'taken' | 'review_queue' | 'cannot_check' }> {
  if (!MODERATORS.has(me.role)) return { ok: false, reason: 'forbidden' };
  const told = decision === 'removed' ? readRuling({ rule: ruling.rule, toHim: ruling.toHim }) : null;
  if (!UUID.test(holdId) || (decision === 'removed' && !told)) return { ok: false, reason: 'bad_request' };
  const client = await getPool('operational').connect();
  let man = '', postId = '';
  const no = async (reason: 'gone' | 'own' | 'changed' | 'taken' | 'review_queue' | 'cannot_check') => { await client.query('ROLLBACK'); return { ok: false as const, reason }; };
  try {
    await client.query('BEGIN');
    // the post is locked first, as an edit and a report's decision do, so none of them can pass each other
    await client.query(`SELECT 1 FROM operational.posts WHERE id = (SELECT post_id FROM operational.post_holds WHERE id = $1) FOR UPDATE`, [holdId]);
    const p = (await client.query(`SELECT p.id, p.account_id, p.room_id, ${SEEN} AS seen FROM ${HELD_FROM} WHERE h.id = $1 AND ${WAITS}`, [holdId])).rows[0];
    if (!p) return await no('gone');
    if (p.account_id === me.accountId) return await no('own');
    if (await takenByOther(me.accountId, 'post', holdId, client)) return await no('taken'); // L839
    if (p.seen !== seen) return await no('changed');
    if (told) { const may = await mayLandOnHim(client, p.id); if (may !== 'yes') return await no(may); } // L978: covered instead (cover.ts)
    await drop('post', holdId, client);
    [man, postId] = [p.account_id, p.id];
    await client.query(`UPDATE operational.post_holds SET state = $2, decided_by = $3, decided_at = now() WHERE id = $1`, [holdId, decision, me.accountId]);
    if (told) await writeNotices(client, { moderatorId: me.accountId, reportId: holdId, accountId: man, targetKind: 'post', targetRef: postId, roomId: p.room_id, removed: true, ruling: told });
    else await client.query(`UPDATE operational.posts SET hidden = false WHERE id = $1`, [postId]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(me.accountId, 'held.decided', { holdId, decision }); // never the words
  if (told) { if (!already.has(man)) void notify(man, 'System', lines.staffNotice(), holdId, 'staff_notice').catch(() => {}); already.add(man); }
  else { void notify(man, 'System', lines.postLive(), postId, 'your_post').catch(() => {}); void tellAuthor(postId).catch(() => {}); }
  return { ok: true };
}
