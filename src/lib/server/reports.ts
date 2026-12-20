import { getPool } from './db';
import { auditEvent } from './audit';

/**
 * The ENFORCEMENT queue (M6). Lives in the OPERATIONAL store and reads nothing else — distress
 * disclosures sit in clinical.review_items, and this module cannot see that table (proven by
 * scripts/audit/two-queues.mjs and tests/tier1/reports.test.ts). A report is a man's own action
 * through a visible button (accessibility addendum v3.4, E4); it is never produced by the lexicon.
 * The reporter is told nothing about what happens next, beyond the design's own sentence.
 */
export type TargetKind = 'post' | 'member' | 'dm';
export type Decision = 'kept' | 'removed';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MODERATORS: ReadonlySet<string> = new Set(['moderator', 'admin']);

export async function fileReport(
  accountId: string,
  input: { kind: TargetKind; ref: string; roomId?: string | null; reason?: string | null }
): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'bad_request' }> {
  const op = getPool('operational');
  let isDemo = false;
  if (input.kind === 'post') {
    if (!UUID.test(input.ref)) return { ok: false, reason: 'not_found' };
    const { rows } = await op.query('SELECT is_demo FROM operational.posts WHERE id = $1 AND deleted_at IS NULL', [input.ref]);
    if (!rows.length) return { ok: false, reason: 'not_found' };
    isDemo = rows[0].is_demo === true;
  } else {
    if (!input.ref || input.ref.length > 64) return { ok: false, reason: 'bad_request' };
    // member/DM targets are the design's demo people until DMs and profiles are wired — say so on the row
    const { rows } = await op.query('SELECT 1 FROM operational.accounts WHERE lower(handle) = lower($1)', [input.ref]);
    isDemo = input.kind === 'dm' || !rows.length;
  }
  const { rows } = await op.query(
    `INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason, is_demo_target)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [accountId, input.kind, input.ref, input.roomId ?? null, input.reason?.trim() || null, isDemo]
  );
  await auditEvent(accountId, 'report.filed', { reportId: rows[0].id, kind: input.kind }); // ids only, never the reason
  return { ok: true };
}

export type OpenReport = {
  id: string; createdAt: string; kind: TargetKind; ref: string; roomId: string | null; reason: string | null; isDemo: boolean;
  target: { body: string; handle: string } | null; // the reported post, read from the operational store
};

/** Open reports, oldest first, with the reported post's text where the target is a post. Reporter ids are never returned.
 * One page (F-02); use openReportsWithSubjects for the total and the cursor to the next page. */
export async function openReports(limit = 50, after: string | null = null): Promise<OpenReport[]> {
  return (await openReportsWithSubjects(limit, after)).items;
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3,6}Z$/;
/** F-02: the page cursor is "<created_at ISO>|<report id>" of the last report shown. Anything else is refused. */
function parseCursor(after: string): { at: string; id: string } {
  const [at, id, extra] = after.split('|');
  if (extra !== undefined || !ISO.test(at ?? '') || Number.isNaN(Date.parse(at)) || !UUID.test(id ?? '')) throw new Error('bad report cursor');
  return { at, id };
}

/** L350: the same list, plus the account ids of the men whose post or profile is shown (for his access log only; never sent to a page).
 * F-02 (crisis review, 19 Dec): it was the oldest 50 and nothing more — report 51 could not be reached. Now one page of
 * up to `limit`, oldest first by (created_at, id), after the cursor `after`; `total` counts every open report and `next`
 * is the cursor to the following page (null on the last). */
export async function openReportsWithSubjects(limit = 50, after: string | null = null): Promise<{ items: OpenReport[]; subjects: string[]; reporters: string[]; total: number; next: string | null }> {
  const op = getPool('operational');
  const cur = after ? parseCursor(after) : null;
  const size = Math.max(1, Math.min(limit, 200));
  const { rows } = await op.query(
    `SELECT r.id, r.created_at, r.target_kind, r.target_ref, r.room_id, r.reason, r.is_demo_target,
            to_char(r.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_at,
            p.body AS post_body, a.handle AS post_handle, COALESCE(p.account_id, m.id)::text AS subject, r.reporter_account_id::text AS reporter
       FROM operational.reports r
       LEFT JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = r.target_ref
       LEFT JOIN operational.accounts a ON a.id = p.account_id
       LEFT JOIN operational.accounts m ON r.target_kind = 'member' AND lower(m.handle) = lower(r.target_ref) AND m.created_at <= r.created_at -- never a later account that took the same handle
      WHERE r.status = 'open' AND ($2::timestamptz IS NULL OR (r.created_at, r.id) > ($2::timestamptz, $3::uuid))
      ORDER BY r.created_at, r.id LIMIT $1`,
    [size + 1, cur?.at ?? null, cur?.id ?? null]
  );
  const more = rows.length > size;
  const page = more ? rows.slice(0, size) : rows;
  const total = (await op.query(`SELECT count(*)::int AS n FROM operational.reports WHERE status = 'open'`)).rows[0].n as number;
  const items = page.map((r: Record<string, any>) => ({
    id: r.id, createdAt: (r.created_at as Date).toISOString(), kind: r.target_kind, ref: r.target_ref, roomId: r.room_id,
    reason: r.reason, isDemo: r.is_demo_target, target: r.post_body != null ? { body: r.post_body, handle: r.post_handle } : null
  }));
  const ids = (k: string) => page.map((r: Record<string, any>) => r[k] as string | null).filter((x): x is string => !!x);
  const last = page[page.length - 1] as Record<string, any> | undefined;
  // the cursor keeps the database's microseconds: a millisecond JavaScript Date would skip or repeat reports filed in the same ms
  const next = more && last ? `${last.cursor_at}|${last.id}` : null;
  return { items, subjects: ids('subject'), reporters: ids('reporter'), total, next }; // the reporter's own words (the reason) are on the screen too
}

/** A moderator's decision. 'removed' on a post hides it from every feed and room — the ONLY writer of posts.hidden. */
export async function decideReport(
  moderator: { accountId: string; role: string }, reportId: string, decision: Decision, note: string
): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'not_found' | 'bad_request' }> {
  if (!MODERATORS.has(moderator.role)) return { ok: false, reason: 'forbidden' };
  if (!UUID.test(reportId) || !note.trim() || note.length > 300) return { ok: false, reason: 'bad_request' };
  const op = getPool('operational');
  const client = await op.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE operational.reports SET status = $2, decided_by = $3, decided_at = now(), decision_note = $4
        WHERE id = $1 AND status = 'open' RETURNING target_kind, target_ref`,
      [reportId, decision, moderator.accountId, note.trim()]
    );
    if (!rows.length) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_found' }; }
    if (decision === 'removed' && rows[0].target_kind === 'post') {
      await client.query('UPDATE operational.posts SET hidden = true WHERE id::text = $1', [rows[0].target_ref]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(moderator.accountId, 'report.decided', { reportId, decision }); // never the note
  return { ok: true };
}
