import cfg from '../../../config/walls.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { earn } from './man-power';
import { createPost, type CreatePostResult } from './posts';
import { countsSeen, trustedSees, notMuted } from './post-access';
import { notify, lines } from './notifications';

/**
 * F2 — the Wins wall (N96, MJ-17) and Pass it down (N97). OPERATIONAL store. Wins, questions and answers are posts in two
 * rooms marked `wall`, so publishing, the pre-sort, reports, blocks, edit and delete are the ones every post has.
 * Newest first, always: no count, reaction or person moves a post up. Counts go to the author alone.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FROM = `FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id`;
const SEEN = `NOT p.hidden AND p.deleted_at IS NULL AND NOT p.is_demo AND a.deletion_requested_at IS NULL AND ${trustedSees('$1')}`;
const QUIET = notMuted('$1', 'p.account_id'); // F19: men he muted stay out of the lists
/** exact to the microsecond, so a page never skips or repeats a post */
const CURSOR = (t: string, id: string) => `to_char(${t} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') || '_' || ${id}`;
export function cursor(after: string | null | undefined): [string, string] | [null, null] {
  const [at, id] = String(after ?? '').split('_');
  return /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(at) && !Number.isNaN(Date.parse(at)) && UUID.test(id ?? '') ? [at, id] : [null, null];
}

export interface Win {
  id: string; handle: string; body: string; theme: string; at: string; edited: boolean; mine: boolean; myRespect: boolean; mySolidarity: boolean;
  othersCanTry: boolean; tried: boolean;
  /** the author's, and everyone's while he shows them (F4) */
  counts: { respectN: number; solidarityN: number } | null;
  /** the author's alone */
  own: { triedN: number; showCounts: boolean } | null;
}

export const postWin = (accountId: string, w: { body: string; theme: string; othersCanTry: boolean; clientRef?: string }): Promise<CreatePostResult> =>
  createPost({ accountId, roomId: cfg.wins.id, body: w.body, clientRef: w.clientRef, wall: { theme: w.theme, othersCanTry: w.othersCanTry } });

export async function winsWall(viewer: string, opts: { theme?: string | null; after?: string | null; /** one man's only (N53) */ by?: string } = {}): Promise<{ items: Win[]; more: string | null }> {
  const [at, lastId] = cursor(opts.after);
  const { rows } = await getPool('operational').query(
    `SELECT p.id, a.handle, p.body, w.theme, p.created_at, p.edited_at, p.show_counts, (p.account_id = $1) AS mine, w.others_can_try,
            EXISTS (SELECT 1 FROM operational.win_tries t WHERE t.post_id = p.id AND t.account_id = $1) AS tried,
            EXISTS (SELECT 1 FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id = $1 AND x.kind = 'respect') AS my_respect,
            EXISTS (SELECT 1 FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id = $1 AND x.kind = 'solidarity') AS my_solidarity,
            CASE WHEN ${countsSeen('$1')} THEN (SELECT count(*)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.kind = 'respect') END AS respect_n,
            CASE WHEN ${countsSeen('$1')} THEN (SELECT count(*)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.kind = 'solidarity') END AS solidarity_n,
            CASE WHEN p.account_id = $1 THEN (SELECT count(*)::int FROM operational.win_tries t WHERE t.post_id = p.id) END AS tried_n,
            ${CURSOR('p.created_at', 'p.id')} AS cursor
       ${FROM} JOIN operational.post_wins w ON w.post_id = p.id
      WHERE p.room_id = $2 AND p.parent_id IS NULL AND ${SEEN} AND ${QUIET} AND ($3::text IS NULL OR w.theme = $3) AND ($7::uuid IS NULL OR p.account_id = $7)
        AND ($4::timestamptz IS NULL OR (p.created_at, p.id) < ($4::timestamptz, $5::uuid))
      ORDER BY p.created_at DESC, p.id DESC LIMIT $6`,
    [viewer, cfg.wins.id, opts.theme && cfg.wins.themes.includes(opts.theme) ? opts.theme : null, at, lastId, cfg.perPage + 1, opts.by ?? null]);
  const page = rows.slice(0, cfg.perPage);
  return {
    items: page.map((r) => ({
      id: r.id, handle: r.handle, body: r.body, theme: r.theme, at: r.created_at.toISOString(), edited: r.edited_at !== null, mine: r.mine,
      myRespect: r.my_respect, mySolidarity: r.my_solidarity, othersCanTry: r.others_can_try, tried: r.tried,
      counts: r.respect_n === null ? null : { respectN: r.respect_n, solidarityN: r.solidarity_n }, own: r.mine ? { triedN: r.tried_n, showCounts: r.show_counts } : null
    })),
    more: rows.length > page.length ? page[page.length - 1].cursor : null
  };
}

/** "Try this too" (Δ163): only on a win whose author ticked it, never his own. The author sees one more, never who. */
export async function tryWin(accountId: string, postId: string): Promise<{ ok: true; body: string; theme: string } | { ok: false; reason: 'not_found' }> {
  if (!UUID.test(postId)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  const w = (await op.query(
    `SELECT p.body, w.theme ${FROM} JOIN operational.post_wins w ON w.post_id = p.id
      WHERE p.id = $2 AND w.others_can_try AND p.account_id <> $1 AND ${SEEN}`, [accountId, postId])).rows[0];
  if (!w) return { ok: false, reason: 'not_found' };
  await op.query(`INSERT INTO operational.win_tries (post_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [postId, accountId]);
  return { ok: true, body: w.body, theme: w.theme };
}

export interface Answer { id: string; handle: string; grootman: boolean; body: string; at: string; edited: boolean; mine: boolean; helpful: boolean }
export interface Question { id: string; handle: string; body: string; at: string; edited: boolean; mine: boolean; open: boolean; answers: Answer[]; moreAnswers: boolean }
const ANSWERS_SHOWN = 3;

export const askQuestion = (accountId: string, body: string, clientRef?: string): Promise<CreatePostResult> => createPost({ accountId, roomId: cfg.passdown.id, body, clientRef, wall: {} });

/** Questions, newest first, each with its first answers; the rest are on the question's own page (N8). A mark is shown to the
 *  man who asked and the man who answered, and to nobody else. */
export async function passItDown(viewer: string, after?: string | null): Promise<{ items: Question[]; more: string | null }> {
  const [at, lastId] = cursor(after);
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT p.id, a.handle, p.body, p.created_at, p.edited_at, (p.account_id = $1) AS mine, NOT p.replies_closed AS open, ${CURSOR('p.created_at', 'p.id')} AS cursor
       ${FROM} WHERE p.room_id = $2 AND p.parent_id IS NULL AND ${SEEN} AND ${QUIET}
        AND ($3::timestamptz IS NULL OR (p.created_at, p.id) < ($3::timestamptz, $4::uuid))
      ORDER BY p.created_at DESC, p.id DESC LIMIT $5`, [viewer, cfg.passdown.id, at, lastId, cfg.perPage + 1]);
  const page = rows.slice(0, cfg.perPage);
  const answers = page.length ? (await op.query(
    `SELECT * FROM (
       SELECT p.id, p.parent_id, a.handle, p.body, p.created_at, p.edited_at, (p.account_id = $1) AS mine,
              EXISTS (SELECT 1 FROM operational.mentorship g WHERE g.grootman_id = p.account_id AND g.status = 'active') AS grootman,
              EXISTS (SELECT 1 FROM operational.helpful_marks h WHERE h.answer_id = p.id AND (h.marked_by = $1 OR p.account_id = $1)) AS helpful,
              row_number() OVER (PARTITION BY p.parent_id ORDER BY p.created_at, p.id) AS nth
         ${FROM} WHERE p.parent_id = ANY($2::uuid[]) AND ${SEEN} AND ${QUIET}) x
      WHERE nth <= $3 ORDER BY created_at, id`, [viewer, page.map((r) => r.id), ANSWERS_SHOWN + 1])).rows : [];
  return {
    items: page.map((q) => {
      const its = answers.filter((r) => r.parent_id === q.id);
      return {
        id: q.id, handle: q.handle, body: q.body, at: q.created_at.toISOString(), edited: q.edited_at !== null, mine: q.mine, open: q.open,
        answers: its.slice(0, ANSWERS_SHOWN).map((r) => ({
          id: r.id, handle: r.handle, grootman: r.grootman, body: r.body, at: r.created_at.toISOString(), edited: r.edited_at !== null, mine: r.mine, helpful: r.helpful
        })),
        moreAnswers: its.length > ANSWERS_SHOWN
      };
    }),
    more: rows.length > page.length ? page[page.length - 1].cursor : null
  };
}

/** Only the man who asked may say an answer helped, and never his own. The man who answered is told once. */
export async function markHelpful(accountId: string, answerId: string, on: boolean): Promise<{ ok: true; helpful: boolean } | { ok: false; reason: 'not_found' }> {
  if (!UUID.test(answerId)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  const ans = (await op.query(
    `SELECT p.account_id ${FROM} JOIN operational.posts q ON q.id = p.parent_id
      WHERE p.id = $2 AND p.room_id = $3 AND q.account_id = $1 AND p.account_id <> $1
        AND NOT q.hidden AND q.deleted_at IS NULL AND ${SEEN}`, [accountId, answerId, cfg.passdown.id])).rows[0];
  if (!ans) return { ok: false, reason: 'not_found' };
  if (!on) {
    await op.query(`DELETE FROM operational.helpful_marks WHERE answer_id = $1`, [answerId]);
    return { ok: true, helpful: false };
  }
  const ins = await op.query(`INSERT INTO operational.helpful_marks (answer_id, marked_by) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING answer_id`, [answerId, accountId]);
  if (ins.rowCount) {
    await auditEvent(accountId, 'answer.marked_helpful', { postId: answerId });
    const told = await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND ref = $2 AND text = $3 LIMIT 1`, [ans.account_id, answerId, lines.helpful()]);
    if (!told.rowCount) { void notify(ans.account_id, 'Mentions', lines.helpful(), answerId, 'your_answer', accountId); void earn(ans.account_id, 'backed'); } // on, off, on: told once, and it earns once
  }
  return { ok: true, helpful: true };
}
