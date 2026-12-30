import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { getPool } from './db';
import { lines, notify } from './notifications';

/**
 * F440 (GM-22) — how a co-signed goal is going, shown to the grootman who co-signed it. OPERATIONAL store. Nothing goes by itself: each time the man
 * presses, exactly what his page listed is sent and takes the place of what was there. A pause is only a pause; nothing says he failed.
 */
/** which words he said yes to: the ones on /cosign/mine/[id]. A change there needs a new version here. ⟦COPY-UNREVIEWED⟧ */
const W = 'goal-news-v0';
export type Stands = 'going' | 'paused' | 'reached';
export interface GoalNews { days: number; stands: Stands; line: string | null; at: string }
export interface MyGoal { id: string; title: string; by: string; news: GoalNews | null }

export const NEWS = 's.news_at, s.news_days, s.news_state, s.news_enc';
export type NewsRow = { news_at: Date | null; news_days: number | null; news_state: Stands | null; news_enc: Buffer | null };
export const newsOf = (r: NewsRow): GoalNews | null => (r.news_at ? { days: r.news_days!, stands: r.news_state!, line: r.news_enc ? decryptField(r.news_enc) : null, at: r.news_at.toISOString() } : null);

/** his own copy, co-signed, with a grootman he still has: only then is there somebody to show it to */
const LIVE = `s.member_id = $1 AND s.id::text = lower($2) AND s.cosigned_at IS NOT NULL AND m.id = s.mentorship_id AND m.status = 'active' AND g.id = m.grootman_id AND g.deletion_requested_at IS NULL`;
export async function myGoal(me: string, id: string): Promise<MyGoal | null> {
  const r = (await getPool('operational').query(`SELECT s.id, s.title_enc, g.handle, ${NEWS} FROM operational.goal_shares s, operational.mentorship m, operational.accounts g WHERE ${LIVE}`, [me, id])).rows[0];
  return r ? { id: r.id, title: decryptField(r.title_enc), by: r.handle, news: newsOf(r) } : null;
}

export async function showGoal(me: string, id: string, n: { days: number; stands: Stands; line: string }): Promise<boolean> {
  const op = getPool('operational'), line = n.line.trim();
  const r = (await op.query(`UPDATE operational.goal_shares s SET news_at = now(), news_days = $3, news_state = $4, news_enc = $5, news_wording = $6 FROM operational.mentorship m, operational.accounts g WHERE ${LIVE}
    RETURNING m.grootman_id, (SELECT handle FROM operational.accounts WHERE id = $1) AS his`, [me, id, n.days, n.stands, line ? encryptField(line) : null, W])).rows[0];
  if (!r) return false;
  await auditEvent(me, 'goal.shown', { wording: W }); // his yes and to which words; never what or whom
  void (async () => {
    // one notice a day from one man, however often he shows it
    const text = lines.goalNews(r.his), told = await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = 'goalNews' AND text = $2 AND created_at > now() - interval '1 day' LIMIT 1`, [r.grootman_id, text]);
    if (!told.rowCount) await notify(r.grootman_id, 'Mentions', text, null, 'goalNews', me);
  })().catch(() => {});
  return true;
}

/** the grootman sees again only what he saw when he co-signed */
export async function hideGoal(me: string, id: string): Promise<boolean> {
  const r = await getPool('operational').query(`UPDATE operational.goal_shares SET news_at = NULL, news_days = NULL, news_state = NULL, news_enc = NULL, news_wording = NULL WHERE member_id = $1 AND id::text = lower($2) AND news_at IS NOT NULL`, [me, id]);
  if (r.rowCount) await auditEvent(me, 'goal.hidden', {});
  return !!r.rowCount;
}
