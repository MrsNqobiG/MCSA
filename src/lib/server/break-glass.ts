import { getPool } from './db';
import { auditEvent } from './audit';
import { LOG_ROLES, markOf, type LogRole } from './log-viewer';
import { lines, notify } from './notifications';

/**
 * F192 (AD-04) — the times somebody opened what is normally closed to him: an admin the distress queue (he writes why first), or a
 * professional his own ticket during a lockdown. Read from the audit log, which nobody can change; OPERATIONAL holds who was told and what
 * a different admin has looked at. A role and a mark, never a name (a name needs two admins, AD-02). Never a post, a man or a ticket.
 */
export const REVIEW_HOURS = 24;
type Kind = 'distress_queue' | 'lockdown';
interface Group { actor: string; role: LogRole; kind: Kind; n: number; first: Date; last: Date; firstId: string; lastId: string; reasons: string[]; moreReasons: number }
const REASONS = 10;
export interface Use { key: string; kind: Kind; role: string; mark: string; mine: boolean; count: number; first: string; last: string; upto: string; reasons: string[]; moreReasons: number; late: boolean }

/** what nobody has looked at yet, by person and kind. An admin's visits are counted for whoever is an admin now, and (F484) for whoever was one, up to the day that role ended: leaving never takes them out of the review. */
async function open(upto: string | null = null): Promise<Group[]> {
  const op = getPool('operational');
  const staff = new Map((await op.query(`SELECT id::text, role FROM operational.accounts WHERE role IN ('admin', 'moderator', 'expert')`)).rows.map((r) => [r.id as string, r.role as LogRole]));
  const seen = (await op.query('SELECT actor_id::text AS a, kind, max(upto)::text AS upto FROM operational.break_glass_reviews GROUP BY 1, 2')).rows as { a: string; kind: Kind; upto: string }[];
  const admins = [...staff].filter(([, r]) => r === 'admin').map(([id]) => id);
  const was = (await op.query(`SELECT account_id::text AS id, max(at) AS until FROM (SELECT account_id, removed_at AS at FROM operational.role_removals WHERE was = 'admin' UNION ALL SELECT account_id, done_at FROM operational.staff_step_backs WHERE was = 'admin' AND done_at IS NOT NULL) x GROUP BY 1`)).rows as { id: string; until: Date }[];
  // F495: counted by the database, over every visit nobody has looked at. It read the newest 5,000 visits of everybody before, so many ordinary ones could push an old one out of the review
  const { rows } = await getPool('audit').query(
    `SELECT log.actor, log.kind, count(*)::int AS n, min(log.id)::text AS "firstId", max(log.id)::text AS "lastId", min(log.at) AS first, max(log.at) AS last, (array_agg(log.role ORDER BY log.id DESC))[1] AS role,
            (array_agg(log.reason ORDER BY log.id DESC) FILTER (WHERE log.reason <> ''))[1:500] AS reasons, count(DISTINCT log.reason) FILTER (WHERE log.reason <> '')::int AS why
       FROM (SELECT id, at, actor, CASE event_type WHEN 'lockdown.break_glass' THEN 'lockdown' ELSE 'distress_queue' END AS kind, btrim(meta->>'reason') AS reason, meta->>'role' AS role FROM audit.log
              WHERE (event_type = 'review.queue_viewed' AND (actor = ANY($1) OR EXISTS (SELECT 1 FROM unnest($2::text[], $3::timestamptz[]) w(id, until) WHERE w.id = actor AND at <= w.until))) OR event_type = 'lockdown.break_glass') log
       LEFT JOIN unnest($4::text[], $5::text[], $6::bigint[]) s(a, kind, upto) ON s.a = log.actor AND s.kind = log.kind
      WHERE (s.upto IS NULL OR log.id > s.upto) AND ($7::bigint IS NULL OR log.id <= $7) GROUP BY log.actor, log.kind ORDER BY max(log.id) DESC`,
    [admins, was.map((w) => w.id), was.map((w) => w.until), seen.map((r) => r.a), seen.map((r) => r.kind), seen.map((r) => r.upto), upto]);
  const groups = rows.map((r): Group => { const reasons = [...new Set<string>(r.reasons ?? [])].slice(0, REASONS); return { ...r, reasons, moreReasons: r.why - reasons.length, role: r.kind === 'distress_queue' ? 'admin' : staff.get(r.actor) ?? (Object.hasOwn(LOG_ROLES, r.role ?? '') ? r.role as LogRole : 'expert') }; });
  // F490: an account deleted for good can hold no review and no notice, and its line would have stopped both for everybody. The visit stays in the audit log.
  const here = new Set((await op.query('SELECT id::text FROM operational.accounts WHERE id = ANY($1::uuid[])', [groups.map((g) => g.actor)])).rows.map((r) => r.id as string));
  return groups.filter((g) => here.has(g.actor));
}
const lateAt = (g: Group) => g.first.getTime() < Date.now() - REVIEW_HOURS * 3_600_000;

export async function toLookAt(admin: { accountId: string; role: string }): Promise<Use[]> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  return (await open()).map((g) => ({
    key: `${g.kind}:${markOf(g.actor)}`, kind: g.kind, role: LOG_ROLES[g.role], mark: markOf(g.actor), mine: g.actor === admin.accountId, count: g.n,
    first: g.first.toISOString(), last: g.last.toISOString(), upto: g.lastId, reasons: g.reasons, moreReasons: g.moreReasons, late: lateAt(g)
  })).sort((a, b) => a.first.localeCompare(b.first));
}
/** `upto`: the newest use on his screen, so one that came after is never marked as looked at */
export async function lookedAt(admin: { accountId: string; role: string }, key: string, upto: string, note: string): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'bad_note' | 'own' | 'gone' }> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const words = note.trim(); if (!words || words.length > 300) return { ok: false, reason: 'bad_note' };
  const g = /^\d{1,18}$/.test(upto) ? (await open(upto)).find((x) => `${x.kind}:${markOf(x.actor)}` === key) : undefined; // only what was on his screen
  if (!g) return { ok: false, reason: 'gone' };
  if (g.actor === admin.accountId) return { ok: false, reason: 'own' };
  const r = await getPool('operational').query('INSERT INTO operational.break_glass_reviews (actor_id, kind, upto, uses, note, reviewed_by) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING', [g.actor, g.kind, g.lastId, g.n, words, admin.accountId]);
  if (!r.rowCount) return { ok: false, reason: 'gone' };
  await auditEvent(admin.accountId, 'break_glass.reviewed', { kind: g.kind, uses: g.n, upto: g.lastId });
  return { ok: true };
}
export interface Looked { kind: Kind; mark: string; uses: number; at: string; by: string | null; note: string }
export async function lookedAtBefore(admin: { role: string }): Promise<Looked[]> {
  if (admin.role !== 'admin') throw new Error('forbidden');
  return (await getPool('operational').query('SELECT * FROM operational.break_glass_reviews ORDER BY reviewed_at DESC LIMIT 30')).rows
    .map((r) => ({ kind: r.kind, mark: markOf(r.actor_id), uses: r.uses, at: r.reviewed_at.toISOString(), by: r.reviewed_by ? markOf(r.reviewed_by) : null, note: r.note }));
}
/** Every few minutes (hooks.server.ts): the other admins are told, once until somebody has looked. */
export async function tellBreakGlass(): Promise<number> {
  const op = getPool('operational'); let told = 0;
  for (const g of await open()) {
    // told before and not looked at since: the same line would only be noise
    const r = await op.query(
      `INSERT INTO operational.break_glass_told AS t (actor_id, kind, told_to) SELECT id, $2, $3 FROM operational.accounts WHERE id = $1 ON CONFLICT (actor_id, kind) DO UPDATE SET told_to = EXCLUDED.told_to, captured_at = now()
        WHERE t.told_to < $4`, [g.actor, g.kind, g.lastId, g.firstId]);
    if (!r.rowCount) continue;
    told++;
    for (const a of (await op.query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [g.actor])).rows) void notify(a.id, 'System', lines.breakGlass(), null, 'breakGlass').catch(() => {});
  }
  return told;
}
export async function breakGlassWaiting(): Promise<{ n: number; late: boolean }> { const g = await open(); return { n: g.length, late: g.some(lateAt) }; }
