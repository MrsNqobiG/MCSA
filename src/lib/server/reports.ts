import type { PoolClient } from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { readRuling, writeNotices, type Ruling } from './notices';

/**
 * The ENFORCEMENT queue (M6). Lives in the OPERATIONAL store and reads nothing else — distress
 * disclosures sit in clinical.review_items, and this module cannot see that table (proven by
 * scripts/audit/two-queues.mjs and tests/tier1/reports.test.ts). A report is a man's own action
 * through a visible button (accessibility addendum v3.4, E4); it is never produced by the lexicon.
 * The reporter is told nothing about what happens next, beyond the design's own sentence.
 */
export type TargetKind = 'post' | 'member' | 'dm' | 'shoutout';
export type Decision = 'kept' | 'removed';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MODERATORS: ReadonlySet<string> = new Set(['moderator', 'admin']);

export async function fileReport(
  accountId: string,
  input: { kind: TargetKind; ref: string; roomId?: string | null; reason?: string | null }
): Promise<{ ok: true; already?: true } | { ok: false; reason: 'not_found' | 'bad_request' }> {
  const op = getPool('operational');
  let isDemo = false;
  if (input.kind === 'post') {
    if (!UUID.test(input.ref)) return { ok: false, reason: 'not_found' };
    const { rows } = await op.query('SELECT is_demo FROM operational.posts WHERE id = $1 AND deleted_at IS NULL', [input.ref]);
    if (!rows.length) return { ok: false, reason: 'not_found' };
    isDemo = rows[0].is_demo === true;
  } else if (input.kind === 'shoutout') { // F2: the man who got it, or anyone once it is shown
    if (!UUID.test(input.ref) || !(await op.query(`SELECT 1 FROM operational.shoutouts WHERE id = $1 AND NOT removed AND deleted_at IS NULL AND (to_id = $2 OR shown_on <> 'private')`, [input.ref, accountId])).rowCount) return { ok: false, reason: 'not_found' };
  } else {
    if (!input.ref || input.ref.length > 64) return { ok: false, reason: 'bad_request' };
    // a name nobody has is one of the design's sample people: the row says so. F17: a real man's conversation is a real report
    const { rows } = await op.query('SELECT 1 FROM operational.accounts WHERE lower(handle) = lower($1)', [input.ref]);
    isDemo = !rows.length;
  }
  // F30: one open report from one man about one thing. The same one again (he forgot, or the first answer got lost) adds no
  // second row; his new words are added to it, and when there is no room
  // for them they are a report of their own, so nothing he said is dropped
  const reason = input.reason?.trim() || null;
  const db = await op.connect();
  let id: string;
  try {
    await db.query('BEGIN');
    await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`report:${accountId}:${input.kind}:${input.ref.toLowerCase()}`]);
    const first = (await db.query(
      `SELECT id, reason FROM operational.reports WHERE reporter_account_id = $1 AND target_kind = $2 AND lower(target_ref) = lower($3) AND status = 'open' ORDER BY created_at DESC LIMIT 1 FOR UPDATE`,
      [accountId, input.kind, input.ref])).rows[0] as { id: string; reason: string | null } | undefined;
    const both = [first?.reason, reason].filter(Boolean).join(' / '), told = !reason || first?.reason?.includes(reason) === true;
    if (first && (told || both.length <= 300)) {
      if (!told) await db.query('UPDATE operational.reports SET reason = $2 WHERE id = $1', [first.id, both]);
      await db.query('COMMIT');
      return { ok: true, already: true };
    }
    id = (await db.query(
      `INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason, is_demo_target)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`, [accountId, input.kind, input.ref, input.roomId ?? null, reason, isDemo])).rows[0].id;
    await db.query('COMMIT');
  } catch (e) { await db.query('ROLLBACK').catch(() => {}); throw e; } finally { db.release(); }
  await auditEvent(accountId, 'report.filed', { reportId: id, kind: input.kind }); // ids only, never the reason
  return { ok: true };
}

export type OpenReport = {
  id: string; createdAt: string; kind: TargetKind; ref: string; roomId: string | null; reason: string | null; isDemo: boolean;
  /** the reported post, read from the operational store; `before`: what it said before each edit, oldest first (staff only) */
  target: { body: string; handle: string; before: string[] } | null;
  /** MD-08 (L1144): the post a reported reply answered, so words are not judged on their own. Only what the room can read anyway; never from a private Fireside or a crew. */
  replyTo: { body: string; handle: string } | null;
  /** earlier decisions on the same post, shoutout or profile, newest first (the last three) */
  earlier: { decision: Decision; at: string; note: string }[];
};

/** Open reports, oldest first, with the reported post's text where the target is a post. Reporter ids are never returned. */
export async function openReports(limit = 50): Promise<OpenReport[]> {
  return (await openReportsWithSubjects(limit)).items;
}

/** L791: every open report, however many the list shows. */
export async function openReportCount(): Promise<number> {
  return (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.reports WHERE status = 'open'`)).rows[0].n;
}

/** L350: the same list, plus how many are open in all and the account ids of the men whose post or profile is shown (for his access log only; never sent to a page). */
export async function openReportsWithSubjects(limit = 50): Promise<{ items: OpenReport[]; subjects: string[]; reporters: string[]; total: number }> {
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT r.id, r.created_at, r.target_kind, r.target_ref, r.room_id, r.reason, r.is_demo_target,
            ARRAY(SELECT e.old_body FROM operational.post_edits e WHERE e.post_id = p.id ORDER BY e.edited_at) AS before,
            COALESCE(p.body, s.line) AS post_body, a.handle AS post_handle, COALESCE(p.account_id, s.from_id, m.id)::text AS subject, r.reporter_account_id::text AS reporter,
            q.body AS q_body, q.handle AS q_handle, q.account_id::text AS q_subject,
            (SELECT coalesce(json_agg(x), '[]') FROM (SELECT o.status AS decision, o.decided_at AS at, coalesce(o.decision_note, '') AS note FROM operational.reports o
               WHERE o.target_kind = r.target_kind AND o.target_ref = r.target_ref AND o.status <> 'open' AND r.target_kind IN ('post', 'shoutout') ORDER BY o.decided_at DESC LIMIT 3) x) AS earlier
       FROM operational.reports r
       LEFT JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = r.target_ref
       LEFT JOIN operational.shoutouts s ON r.target_kind = 'shoutout' AND s.id::text = r.target_ref
       LEFT JOIN operational.accounts a ON a.id = COALESCE(p.account_id, s.from_id)
       LEFT JOIN operational.accounts m ON r.target_kind = 'member' AND lower(m.handle) = lower(r.target_ref) AND m.created_at <= r.created_at -- never a later account that took the same handle
       LEFT JOIN LATERAL (SELECT q.body, q.account_id, qa.handle FROM operational.posts q JOIN operational.accounts qa ON qa.id = q.account_id JOIN operational.rooms qr ON qr.id = q.room_id
                           WHERE q.id = p.parent_id AND q.deleted_at IS NULL AND NOT q.hidden AND NOT q.presort_due AND qr.tier NOT IN ('private', 'crew')) q ON true
      WHERE r.status = 'open' ORDER BY r.created_at LIMIT $1`,
    [Math.min(limit, 200)]
  );
  const total = await openReportCount();
  const items = rows.map((r: Record<string, any>) => ({
    id: r.id, createdAt: (r.created_at as Date).toISOString(), kind: r.target_kind, ref: r.target_ref, roomId: r.room_id,
    reason: r.reason, isDemo: r.is_demo_target, target: r.post_body != null ? { body: r.post_body, handle: r.post_handle, before: r.before } : null,
    replyTo: r.q_body != null ? { body: r.q_body, handle: r.q_handle } : null,
    earlier: (r.earlier as { decision: Decision; at: string; note: string }[]).map((e) => ({ ...e, at: new Date(e.at).toISOString() }))
  }));
  const ids = (k: string) => rows.map((r: Record<string, any>) => r[k] as string | null).filter((x): x is string => !!x);
  return { items, subjects: [...ids('subject'), ...ids('q_subject')], reporters: ids('reporter'), total }; // the reporter's own words (the reason) are on the screen too
}

/** MD-10: one open report and the man it is about. Only while it is open, so this is never a way to look a man up. */
export async function aboutReport(reportId: string): Promise<{ id: string; accountId: string; handle: string; kind: 'post' | 'shoutout' | 'member'; words: string | null; room: string | null; canWarn: boolean } | null> {
  if (!UUID.test(reportId)) return null;
  const r = (await getPool('operational').query(
    `SELECT r.id, r.target_kind AS kind, a.id AS account_id, a.handle, COALESCE(p.body, s.line) AS words, m.name AS room, (p.id IS NOT NULL AND NOT p.hidden AND NOT p.is_demo) OR (s.id IS NOT NULL AND NOT s.removed) AS up
       FROM operational.reports r
       LEFT JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = r.target_ref AND p.deleted_at IS NULL
       LEFT JOIN operational.shoutouts s ON r.target_kind = 'shoutout' AND s.id::text = r.target_ref AND s.deleted_at IS NULL
       LEFT JOIN operational.rooms m ON m.id = p.room_id
       JOIN operational.accounts a ON a.id = COALESCE(p.account_id, s.from_id) OR (r.target_kind = 'member' AND lower(a.handle) = lower(r.target_ref) AND a.created_at <= r.created_at)
      WHERE r.id = $1 AND r.status = 'open' AND NOT r.is_demo_target`, [reportId])).rows[0];
  return r ? { id: r.id, accountId: r.account_id, handle: r.handle, kind: r.kind, words: r.words, room: r.room, canWarn: !!r.up } : null;
}

/** A moderator's decision. 'removed' on a post hides it from every feed and room — the ONLY writer of posts.hidden. */
export async function decideReport(
  moderator: { accountId: string; role: string }, reportId: string, decision: Decision, note: string, ruling: Ruling = { rule: '' }, warn = false
): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'not_found' | 'bad_request' }> {
  if (!MODERATORS.has(moderator.role)) return { ok: false, reason: 'forbidden' };
  const told = readRuling(ruling); // F5: the rule and the words he will read
  if (!UUID.test(reportId) || !note.trim() || note.length > 300 || (decision === 'removed' && !told) || (warn && (decision !== 'kept' || !told))) return { ok: false, reason: 'bad_request' };
  const op = getPool('operational');
  const client = await op.connect();
  let man: string | null = null; // F5: whose post or shoutout it was, when he has something to be told
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE operational.reports SET status = $2, decided_by = $3, decided_at = now(), decision_note = $4
        WHERE id = $1 AND status = 'open' RETURNING target_kind, target_ref`,
      [reportId, decision, moderator.accountId, note.trim()]
    );
    if (!rows.length) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_found' }; }
    const { target_kind: kind, target_ref: ref } = rows[0];
    // nothing here takes away a private message or a man, so a decision never says it did (F17)
    if (decision === 'removed' && kind !== 'post' && kind !== 'shoutout') { await client.query('ROLLBACK'); return { ok: false, reason: 'bad_request' }; }
    if (decision === 'removed' && told) {
      const was = (await client.query(kind === 'post'
        ? `SELECT account_id, room_id, hidden AS gone, is_demo FROM operational.posts WHERE id::text = $1 FOR UPDATE`
        : `SELECT from_id AS account_id, NULL AS room_id, removed AS gone, false AS is_demo FROM operational.shoutouts WHERE id::text = $1 FOR UPDATE`, [ref])).rows[0];
      await client.query(kind === 'post' ? 'UPDATE operational.posts SET hidden = true WHERE id::text = $1' : 'UPDATE operational.shoutouts SET removed = true WHERE id::text = $1', [ref]);
      // already down from another report: he has that notice, and only a new timeout is news
      if (was && !was.is_demo && (await writeNotices(client, { moderatorId: moderator.accountId, reportId, accountId: was.account_id, targetKind: kind, targetRef: ref, roomId: was.room_id, removed: !was.gone, ruling: told }))) man = was.account_id;
    }
    if (warn && told) { // MD-10: the post stays, and he is told which rule it broke. Only while it is up, and never to himself.
      const was = kind !== 'post' && kind !== 'shoutout' ? null : (await client.query(kind === 'post'
        ? `SELECT account_id, room_id FROM operational.posts WHERE id::text = $1 AND NOT hidden AND NOT is_demo AND deleted_at IS NULL FOR UPDATE`
        : `SELECT from_id AS account_id, NULL AS room_id FROM operational.shoutouts WHERE id::text = $1 AND NOT removed AND deleted_at IS NULL FOR UPDATE`, [ref])).rows[0];
      if (!was || was.account_id === moderator.accountId) { await client.query('ROLLBACK'); return { ok: false, reason: 'bad_request' }; }
      await writeNotices(client, { moderatorId: moderator.accountId, reportId, accountId: was.account_id, targetKind: kind, targetRef: ref, roomId: was.room_id, removed: false, warned: true, ruling: told });
      man = was.account_id;
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(moderator.accountId, 'report.decided', { reportId, decision, ...(warn && { warned: true }) }); // never the note
  if (man) void notify(man, 'System', lines.staffNotice(), reportId, 'staff_notice');
  return { ok: true };
}

/** F5: a second moderator changed the decision, so the post or shoutout is back. Here, beside the only writer that hides one. */
export async function restoreAfterSecondLook(client: PoolClient, kind: string, ref: string): Promise<void> {
  await client.query(kind === 'post' ? 'UPDATE operational.posts SET hidden = false WHERE id = $1' : 'UPDATE operational.shoutouts SET removed = false WHERE id = $1', [ref]);
}

export type DecidedReport = {
  id: string; filedAt: string; kind: TargetKind; ref: string; reason: string | null; isDemo: boolean;
  decision: Decision; warned: boolean; decidedAt: string; decidedBy: string | null; note: string;
};
const DECIDED_CURSOR = /^d([1-9]\d{0,17})\.([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

/**
 * GH2: the moderators' decision log — decided reports only, newest decision first, who (his handle),
 * when, what and the note he wrote. The enforcement queue only: nothing on the distress side is
 * read here. The reporter is never returned, nor any account id. Paged by an opaque keyset cursor
 * (decided_at in microseconds + the report id); a cursor that does not parse is refused.
 */
export async function decidedReports(
  me: { accountId: string; role: string }, opts: { limit?: number; before?: string } = {}
): Promise<{ items: DecidedReport[]; next: string | null; subjects: string[] }> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  let at: string | null = null, rid: string | null = null;
  if (opts.before !== undefined) {
    const m = DECIDED_CURSOR.exec(opts.before);
    if (!m) throw new Error('bad cursor');
    at = m[1]; rid = m[2];
  }
  const limit = Math.max(1, Math.min(200, Math.floor(opts.limit ?? 50)));
  const { rows } = await getPool('operational').query(
    `SELECT r.id, r.created_at, r.target_kind, r.target_ref, r.reason, r.is_demo_target, r.status, r.decided_at,
            r.decision_note, d.handle AS decided_by, EXISTS (SELECT 1 FROM operational.staff_notices n WHERE n.derived_from = r.id::text AND n.kind = 'warning') AS warned,
            (extract(epoch FROM r.decided_at) * 1000000)::bigint::text AS k,
            COALESCE(p.account_id, m.id)::text AS subject
       FROM operational.reports r
       LEFT JOIN operational.accounts d ON d.id = r.decided_by
       LEFT JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = r.target_ref
       LEFT JOIN operational.accounts m ON r.target_kind = 'member' AND lower(m.handle) = lower(r.target_ref) AND m.created_at <= r.created_at
      WHERE r.status <> 'open'
        AND ($1::bigint IS NULL OR ((extract(epoch FROM r.decided_at) * 1000000)::bigint, r.id) < ($1::bigint, $2::uuid))
      ORDER BY (extract(epoch FROM r.decided_at) * 1000000)::bigint DESC, r.id DESC
      LIMIT $3`,
    [at, rid, limit + 1]
  );
  const page = rows.slice(0, limit);
  const items: DecidedReport[] = page.map((r: Record<string, any>) => ({
    id: r.id, filedAt: (r.created_at as Date).toISOString(), kind: r.target_kind, ref: r.target_ref, reason: r.reason,
    isDemo: r.is_demo_target, decision: r.status, warned: r.warned, decidedAt: (r.decided_at as Date).toISOString(),
    decidedBy: r.decided_by ?? null, note: r.decision_note
  }));
  const last = page[page.length - 1] as Record<string, any> | undefined;
  const next = rows.length > limit && last ? `d${last.k}.${last.id}` : null;
  const subjects = page.map((r: Record<string, any>) => r.subject as string | null).filter((x): x is string => !!x);
  return { items, next, subjects };
}
