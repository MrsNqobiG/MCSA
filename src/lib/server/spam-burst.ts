import burst from '../../../config/spam-burst.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { MODERATORS } from './reports';
import { decideHeld, tellHeld } from './post-holds';
import { leaveAlone } from './leave-distress';
import { withReviewQueue } from './heavy-words';

/**
 * F207 (MD-27) — many posts that say almost the same thing. The app counts and points them out; it holds nothing by itself. One press by a
 * moderator holds the burst, and removing it needs a rule and a yes. OPERATIONAL store, enforcement only: nothing here knows about the
 * distress check, which has already run on each post as it came in. No AI: words in the same order, counted.
 */
type Staff = { accountId: string; role: string };
interface Row { id: string; account_id: string; handle: string; room: string; body: string; reply: boolean; created_at: Date }
export interface BurstPost { id: string; author: string; handle: string; room: string; words: string; reply: boolean; at: string }
export interface Found { key: string; posts: BurstPost[]; men: number; rooms: string[]; words: string; own: number; /** L978: with the review queue, so left up */ care: number }

/** every run of three words, with the case, the marks, the numbers and the web links' own letters taken out: those are what a spammer changes */
export function runs(body: string): Set<string> {
  const w = body.normalize('NFKC').toLowerCase().replace(/(?:https?:\/\/|www\.)\S+/g, ' link ').replace(/\p{N}+/gu, '0').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
  if (w.length < 3) return new Set(w.length ? [w.join(' ')] : []);
  return new Set(w.slice(2).map((_, i) => w.slice(i, i + 3).join(' ')));
}
/** Groups of near-copies. Each post is measured against the first of its group, so a group cannot drift from one text to another. */
export function groups<T extends { id: string; body: string }>(posts: T[]): T[][] {
  const kept: { first: Set<string>; in: T[] }[] = [], byRun = new Map<string, number[]>();
  for (const p of posts) {
    if (p.body.replace(/\s+/g, ' ').trim().length < burst.fewestLetters) continue;
    const mine = runs(p.body), shared = new Map<number, number>();
    for (const r of mine) for (const g of byRun.get(r) ?? []) shared.set(g, (shared.get(g) ?? 0) + 1);
    let best = -1, most = 0;
    for (const [g, n] of shared) { const like = n / (mine.size + kept[g].first.size - n); if (like >= burst.likeness && like > most) [best, most] = [g, like]; }
    if (best >= 0) { kept[best].in.push(p); continue; }
    kept.push({ first: mine, in: [p] });
    for (const r of mine) byRun.set(r, [...(byRun.get(r) ?? []), kept.length - 1]);
  }
  return kept.map((g) => g.in).filter((g) => g.length >= burst.fewestPosts);
}

const shape = (r: Row): BurstPost => ({ id: r.id, author: r.account_id, handle: r.handle, room: r.room, words: r.body, reply: r.reply, at: r.created_at.toISOString() });
/** Posts other men can see now, in rooms any member can read: never a private Fireside, a crew, a sensitive room, or words kept to his majita. */
async function lately(): Promise<Row[]> {
  return (await getPool('operational').query<Row>(
    `SELECT * FROM (SELECT p.id, p.account_id, a.handle, r.name AS room, p.body, p.parent_id IS NOT NULL AS reply, p.created_at
       FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id JOIN operational.rooms r ON r.id = p.room_id
      WHERE p.created_at > now() - make_interval(hours => $1) AND NOT p.hidden AND p.deleted_at IS NULL AND NOT p.is_demo AND p.visibility <> 'trusted'
        AND NOT EXISTS (SELECT 1 FROM operational.posts t WHERE t.id = p.parent_id AND t.visibility = 'trusted') AND r.tier = 'open' AND a.deletion_requested_at IS NULL
      ORDER BY p.created_at DESC LIMIT $2) n ORDER BY created_at, id`, [burst.lookBackHours, burst.newestPostsRead])).rows;
}
/** The bursts that are up now, the largest first. A moderator's own posts are counted but left for somebody else. */
export async function findBursts(me: Staff): Promise<Found[]> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  const all = groups(await lately()), has = await withReviewQueue(all.flat().map((r) => r.id)).catch(() => new Set<string>()); // L978: if it can't tell, the press is checked anyway
  return all.map((g) => {
    const his = g.filter((r) => r.account_id === me.accountId).length, others = g.filter((r) => r.account_id !== me.accountId).map(shape);
    return { key: g[0].id, posts: others, men: new Set(others.map((p) => p.author)).size, rooms: [...new Set(others.map((p) => p.room))], words: g[0].body, own: his, care: others.filter((p) => has.has(p.id)).length };
  }).filter((g) => g.posts.length).sort((a, b) => b.posts.length - a.posts.length);
}

/** One press: everything in the burst that holds this post waits for a person, the ones that came in since he opened the page too. */
export async function holdBurst(me: Staff, postId: string): Promise<{ ok: true; held: number; care: number; burstId: string } | { ok: false; reason: 'forbidden' | 'gone' | 'review_queue' | 'cannot_check' }> {
  if (!MODERATORS.has(me.role)) return { ok: false, reason: 'forbidden' };
  const mine = groups(await lately()).find((g) => g.some((p) => p.id === postId))?.filter((p) => p.account_id !== me.accountId) ?? [];
  if (!mine.length) return { ok: false, reason: 'gone' };
  const client = await getPool('operational').connect();
  let held: { id: string; account_id: string }[] = [], burstId = '', care = 0;
  try {
    await client.query('BEGIN');
    // locked in one order, as every other writer locks one post at a time: words changed since they were compared are left alone
    held = (await client.query(
      `SELECT p.id, p.account_id FROM operational.posts p JOIN unnest($1::uuid[], $2::text[]) AS c(id, body) ON c.id = p.id
        WHERE NOT p.hidden AND p.deleted_at IS NULL AND p.body = c.body ORDER BY p.id FOR UPDATE OF p`, [mine.map((p) => p.id), mine.map((p) => p.body)])).rows;
    const left = await leaveAlone(client, held.map((p) => p.id)); // L978: a post the review queue has is not hidden as spam
    if (left === 'cannot_check') { await client.query('ROLLBACK'); return { ok: false, reason: left }; }
    care = left.size; held = held.filter((p) => !left.has(p.id));
    if (held.length) {
      burstId = (await client.query(`INSERT INTO operational.spam_bursts (held_by) VALUES ($1) RETURNING id`, [me.accountId])).rows[0].id;
      const ids = held.map((p) => p.id);
      await client.query(`INSERT INTO operational.post_holds (post_id, kind, burst_id) SELECT unnest($1::uuid[]), 'burst', $2`, [ids, burstId]);
      await client.query(`UPDATE operational.posts SET hidden = true WHERE id = ANY($1::uuid[])`, [ids]);
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  if (!held.length) return { ok: false, reason: care ? 'review_queue' : 'gone' };
  await auditEvent(me.accountId, 'burst.held', { burstId, posts: held.length }); // how many, never whose or what
  const told = new Set<string>();
  for (const p of held) if (!told.has(p.account_id)) { told.add(p.account_id); void tellHeld(p.account_id, p.id); } // one line a man, not one a post
  return { ok: true, held: held.length, care, burstId };
}

export interface HeldBurst { id: string; at: string; late: boolean; own: number; posts: (BurstPost & { holdId: string; seen: string; care: boolean })[] }
/** The bursts somebody held that still have posts waiting, the oldest first. */
export async function heldBursts(me: Staff): Promise<HeldBurst[]> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  const { rows } = await getPool('operational').query(
    `SELECT b.id AS burst, b.held_at, b.held_at < now() - make_interval(hours => $1) AS late, h.id AS hold, p.id, p.account_id, a.handle, r.name AS room, p.body, p.parent_id IS NOT NULL AS reply, p.created_at, COALESCE(p.edited_at::text, '') AS seen
       FROM operational.spam_bursts b JOIN operational.post_holds h ON h.burst_id = b.id JOIN operational.posts p ON p.id = h.post_id JOIN operational.accounts a ON a.id = p.account_id JOIN operational.rooms r ON r.id = p.room_id
      WHERE h.state = 'waiting' AND p.deleted_at IS NULL AND a.deletion_requested_at IS NULL ORDER BY b.held_at, b.id, p.created_at, p.id LIMIT 1000`, [burst.flagAfterHours]);
  const all = new Map<string, HeldBurst>(), has = await withReviewQueue(rows.map((r) => r.id)).catch(() => new Set<string>());
  for (const r of rows) {
    const b: HeldBurst = all.get(r.burst) ?? { id: r.burst, at: r.held_at.toISOString(), late: r.late, own: 0, posts: [] };
    all.set(r.burst, b);
    if (r.account_id === me.accountId) b.own++; else b.posts.push({ ...shape(r), holdId: r.hold, seen: r.seen, care: has.has(r.id) });
  }
  return [...all.values()].filter((b) => b.posts.length || b.own);
}

/** Removes the ones he read, each as one held post is removed: its own notice and its own second look. Words changed since are left waiting. */
export async function removeBurst(me: Staff, picked: { holdId: string; seen: string }[], ruling: { rule: string; toHim?: string }):
  Promise<{ ok: true; removed: number; changed: number; gone: number; taken?: number; care?: number; unsure?: number } | { ok: false; reason: 'forbidden' | 'bad_request' }> {
  const n: { removed: number; changed: number; gone: number; taken?: number; care?: number; unsure?: number } = { removed: 0, changed: 0, gone: 0 }, told = new Set<string>();
  for (const p of picked) {
    const r = await decideHeld(me, p.holdId, 'removed', p.seen, ruling, told);
    if (r.ok) n.removed++;
    else if (r.reason === 'forbidden' || r.reason === 'bad_request') return { ok: false, reason: r.reason };
    else if (r.reason === 'changed') n.changed++;
    else if (r.reason === 'taken') n.taken = (n.taken ?? 0) + 1; // L839
    else if (r.reason === 'review_queue') n.care = (n.care ?? 0) + 1; // L978
    else if (r.reason === 'cannot_check') n.unsure = (n.unsure ?? 0) + 1;
    else n.gone++;
  }
  return picked.length ? { ok: true, ...n } : { ok: false, reason: 'bad_request' };
}
