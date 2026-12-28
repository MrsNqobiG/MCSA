import { getPool } from './db';

/**
 * F373 (N70): everything written for men that staff look after, of every kind, in one list, with where it stands. It only reads; each thing is changed on its own page.
 * A draft belongs to its author until they send it, so drafts and ones sent back are counted and never named. No man's own words are here.
 */
export const STAGES = ['admin', 'look', 'live', 'over'] as const, KINDS = ['lesson', 'talk', 'event', 'partner'] as const, PAGE = 20;
export type Stage = (typeof STAGES)[number]; export type Kind = (typeof KINDS)[number];
export interface Item { kind: Kind; id: string; title: string; by: string | null; stage: Stage; at: string; partner: boolean; sensitive: boolean }
export interface Content { counts: Record<Stage | 'draft', number>; items: Item[]; total: number }
type Me = { accountId: string; role: string };
/** admin: waits for an admin. look: waits for a second professional (or, if sensitive, a clinician). over: past, called off or taken off. */
const ALL = `(SELECT 'lesson' AS kind, l.id, l.title, COALESCE(l.partner, a.handle) AS by, l.partner IS NOT NULL AS partner, l.sensitive, l.updated_at AS at,
      CASE l.status WHEN 'live' THEN 'live' WHEN 'waiting' THEN 'look' WHEN 'approved' THEN CASE WHEN l.sensitive THEN 'look' ELSE 'admin' END ELSE 'draft' END AS stage
    FROM operational.pro_lessons l LEFT JOIN operational.accounts a ON a.id = l.author_id WHERE l.partner IS NOT NULL OR (a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL)
  UNION ALL SELECT 'talk', t.id, t.title, a.handle, false, false, t.updated_at, CASE t.status WHEN 'proposed' THEN 'admin' ELSE 'draft' END
    FROM operational.pro_talks t JOIN operational.accounts a ON a.id = t.author_id WHERE t.status <> 'scheduled' AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL
  UNION ALL SELECT 'event', e.id, e.title, e.host, false, false, e.starts_at, CASE WHEN e.off_at IS NOT NULL OR e.ends_at <= now() THEN 'over' ELSE 'live' END FROM operational.events e
  UNION ALL SELECT 'partner', p.id, p.name, NULL, true, false, p.updated_at, CASE p.status WHEN 'live' THEN 'live' WHEN 'waiting' THEN 'admin' WHEN 'off' THEN 'over' ELSE 'draft' END
    FROM operational.partners p LEFT JOIN operational.accounts a ON a.id = p.account_id WHERE a.id IS NULL OR a.deletion_requested_at IS NULL) x`;
export async function contentList(me: Me, stage: Stage, kind: Kind | null, page = 1): Promise<Content> {
  const op = getPool('operational'); if (me.role !== 'admin' || !(await op.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount) throw new Error('forbidden');
  const [n, r] = await Promise.all([op.query(`SELECT stage, count(*)::int AS n, count(*) FILTER (WHERE $1::text IS NULL OR kind = $1)::int AS shown FROM ${ALL} GROUP BY stage`, [kind]),
    // what waits: the oldest first. The rest: the newest first
    op.query(`SELECT * FROM ${ALL} WHERE stage = $1 AND ($2::text IS NULL OR kind = $2) ORDER BY ${stage === 'admin' || stage === 'look' ? 'at' : 'at DESC'}, id LIMIT ${PAGE} OFFSET $3`, [stage, kind, (page - 1) * PAGE])]);
  const counts = { admin: 0, look: 0, live: 0, over: 0, draft: 0 }; let total = 0; for (const x of n.rows) { counts[x.stage as Stage | 'draft'] = x.n; if (x.stage === stage) total = x.shown; }
  return { counts, total, items: r.rows.map((x) => ({ kind: x.kind, id: x.id, title: x.title, by: x.by, stage: x.stage, at: x.at.toISOString(), partner: x.partner, sensitive: x.sensitive })) };
}
