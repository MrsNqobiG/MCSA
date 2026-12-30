import { tellPause } from './grootman-pause';
import type { PoolClient } from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { drop, takenByOther } from './moderation-holds';
import { readRuling, writeNotices, type Ruling } from './notices';
import { mayLandOnHim } from './leave-distress';
import { tellSoon } from './moderator-alerts';
import mod from '../../../config/moderation.v0.json';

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

/** MD-24: a moderator is not told on his phone of a report about himself */
const whoItIsAbout = async (i: { kind: TargetKind; ref: string }): Promise<string | null> => (await getPool('operational').query(
  i.kind === 'post' ? 'SELECT account_id AS id FROM operational.posts WHERE id::text = $1' : i.kind === 'shoutout' ? 'SELECT from_id AS id FROM operational.shoutouts WHERE id::text = $1' : 'SELECT id FROM operational.accounts WHERE lower(handle) = lower($1)', [i.ref])).rows[0]?.id ?? null;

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
  if (!isDemo) void whoItIsAbout(input).then((him) => tellSoon('report', [accountId, him])).catch(() => {}); // MD-24 (L979)
  if (!isDemo && (input.kind === 'member' || input.kind === 'dm')) void tellPause(input.ref, 'paused').catch(() => {}); // F160: a grootman's role pauses while it is open
  return { ok: true };
}

/** of report `r`: how often the same thing was reported */
export const TIMES = `(SELECT count(*)::int FROM operational.reports z WHERE z.target_kind = r.target_kind AND lower(z.target_ref) = lower(r.target_ref))`;

export type OpenReport = {
  id: string; createdAt: string; kind: TargetKind; ref: string; roomId: string | null; reason: string | null; isDemo: boolean;
  /** F160: it is about a man who walks with others as their grootman, whose role is paused until it is decided */
  grootman: boolean;
  /** F194: it is about the moderator who is reading; a different one decides */
  mine: boolean;
  /** L984: how often this was reported, decided reports too */
  times: number;
  /** L839: until when he has it himself, or null */
  until: string | null;
  /** the reported post, read from the operational store; `before`: what it said before each edit, oldest first (staff only) */
  /** F193: `what`, `room` and `told` are for the notice he would read; demo content tells nobody, and what is down already was told before */
  target: { body: string; handle: string; before: string[]; what: 'post' | 'reply' | 'shoutout'; room: string | null; told: 'yes' | 'demo' | 'already' } | null;
};

/** Open reports, oldest first, with the reported post's text where the target is a post. Reporter ids are never returned. */
export async function openReports(limit = 50): Promise<OpenReport[]> {
  return (await openReportsWithSubjects(limit)).items;
}

/** L350: the same list, plus the account ids of the men whose post or profile is shown (for his access log only; never sent to a page). */
export async function openReportsWithSubjects(limit = 50, me: string | null = null): Promise<{ items: OpenReport[]; subjects: string[]; reporters: string[] }> {
  const op = getPool('operational');
  // operator Q42: reports about grootmen come first, then the oldest
  const { rows } = await op.query(
    `SELECT r.id, r.created_at, r.target_kind, r.target_ref, r.room_id, r.reason, r.is_demo_target,
            ARRAY(SELECT e.old_body FROM operational.post_edits e WHERE e.post_id = p.id ORDER BY e.edited_at) AS before,
            COALESCE(p.body, s.line) AS post_body, p.parent_id, pr.name AS post_room, p.is_demo AS post_demo, COALESCE(p.hidden, s.removed) AS post_gone, a.handle AS post_handle, COALESCE(p.account_id, s.from_id, m.id)::text AS subject, r.reporter_account_id::text AS reporter,
            k.until_at, ${TIMES} AS times,
            r.target_kind IN ('member', 'dm') AND EXISTS (SELECT 1 FROM operational.accounts z WHERE z.id = $2 AND lower(z.handle) = lower(r.target_ref)) AS mine,
            r.target_kind IN ('member', 'dm') AND EXISTS (SELECT 1 FROM operational.accounts g JOIN operational.mentorship n ON n.grootman_id = g.id AND n.status = 'active' WHERE lower(g.handle) = lower(r.target_ref) AND g.created_at <= r.created_at AND g.id <> r.reporter_account_id) AS grootman
       FROM operational.reports r
       LEFT JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = r.target_ref
       LEFT JOIN operational.rooms pr ON pr.id = p.room_id
       LEFT JOIN operational.shoutouts s ON r.target_kind = 'shoutout' AND s.id::text = r.target_ref
       LEFT JOIN operational.accounts a ON a.id = COALESCE(p.account_id, s.from_id)
       LEFT JOIN operational.accounts m ON r.target_kind = 'member' AND lower(m.handle) = lower(r.target_ref) AND m.created_at <= r.created_at -- never a later account that took the same handle
       LEFT JOIN operational.moderation_holds k ON k.report_id = r.id AND k.until_at > now()
      WHERE r.status = 'open' AND ($2::uuid IS NULL OR k.account_id IS NULL OR k.account_id = $2) -- L839: one somebody else reads is not listed for him
      ORDER BY grootman DESC, r.created_at LIMIT $1`,
    [Math.min(limit, 200), me]
  );
  const items = rows.map((r: Record<string, any>) => ({
    id: r.id, createdAt: (r.created_at as Date).toISOString(), kind: r.target_kind, ref: r.target_ref, roomId: r.room_id,
    reason: r.reason, isDemo: r.is_demo_target, times: r.times, grootman: r.grootman, until: me && r.until_at ? (r.until_at as Date).toISOString() : null, mine: r.mine || (!!me && r.subject === me), target: r.post_body != null ? { body: r.post_body, handle: r.post_handle, before: r.before, what: r.target_kind === 'shoutout' ? 'shoutout' as const : r.parent_id ? 'reply' as const : 'post' as const, room: r.post_room, told: r.post_demo ? 'demo' as const : r.post_gone ? 'already' as const : 'yes' as const } : null
  }));
  const ids = (k: string) => rows.map((r: Record<string, any>) => r[k] as string | null).filter((x): x is string => !!x);
  return { items, subjects: ids('subject'), reporters: ids('reporter') }; // the reporter's own words (the reason) are on the screen too
}

/** A moderator's decision. 'removed' on a post hides it from every feed and room. (post-holds.ts is the only other writer of posts.hidden: a room rule that makes it wait.) */
export async function decideReport(
  moderator: { accountId: string; role: string }, reportId: string, decision: Decision, note: string, ruling: Ruling = { rule: '' }
): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'not_found' | 'bad_request' | 'needs_note' | 'own' | 'taken' | 'review_queue' | 'cannot_check' }> {
  if (!MODERATORS.has(moderator.role)) return { ok: false, reason: 'forbidden' };
  const told = readRuling(ruling); // F5: the rule and the words he will read
  if (!UUID.test(reportId) || note.length > 300 || ((decision === 'removed' || ruling.warn || ruling.timeoutHours) && !told)) return { ok: false, reason: 'bad_request' };
  const op = getPool('operational');
  const client = await op.connect();
  let about: string | null = null; // F160: the man a report about a man was about
  let man: string | null = null; // F5: whose post or shoutout it was, when he has something to be told
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE operational.reports SET status = $2, decided_by = $3, decided_at = now(), decision_note = $4
        WHERE id = $1 AND status = 'open' RETURNING target_kind, target_ref`,
      [reportId, decision, moderator.accountId, note.trim()]
    );
    if (!rows.length) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_found' }; }
    if (await takenByOther(moderator.accountId, 'report', reportId, client)) { await client.query('ROLLBACK'); return { ok: false, reason: 'taken' }; } // L839
    await drop('report', reportId, client);
    const { target_kind: kind, target_ref: ref } = rows[0];
    if (kind === 'member' || kind === 'dm') about = ref;
    // L984 (operator, 25 Oct): a note is his choice, except when he keeps what was reported often
    if (decision === 'kept' && !note.trim() && (await client.query(`SELECT ${TIMES} AS n FROM operational.reports r WHERE r.id = $1`, [reportId])).rows[0].n >= mod.noteWhenReported) { await client.query('ROLLBACK'); return { ok: false, reason: 'needs_note' }; }
    // nothing here takes away a private message or a man, so a decision never says it did (F17)
    if (decision === 'removed' && kind !== 'post' && kind !== 'shoutout') { await client.query('ROLLBACK'); return { ok: false, reason: 'bad_request' }; }
    const step = decision === 'kept' && !!told && (!!ruling.warn || !!told.hours); // F194: it stays up, and he is warned or paused
    const own = kind === 'post' || kind === 'shoutout'
      ? await client.query(`SELECT 1 FROM operational.${kind === 'post' ? 'posts' : 'shoutouts'} WHERE id::text = $1 AND ${kind === 'post' ? 'account_id' : 'from_id'} = $2`, [ref, moderator.accountId])
      : await client.query('SELECT 1 FROM operational.accounts WHERE lower(handle) = lower($1) AND id = $2', [ref, moderator.accountId]);
    if (own.rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'own' }; } // F194: nobody decides a report about himself
    if (step && kind !== 'post' && kind !== 'shoutout') { await client.query('ROLLBACK'); return { ok: false, reason: 'bad_request' }; }
    if (told && kind === 'post') { const may = await mayLandOnHim(client, ref); if (may !== 'yes') { await client.query('ROLLBACK'); return { ok: false, reason: may }; } } // L976, L977: a removal, a warning and a pause alike
    if ((decision === 'removed' || step) && told) {
      const was = (await client.query(kind === 'post'
        ? `SELECT account_id, room_id, hidden AND NOT EXISTS (SELECT 1 FROM operational.post_holds h WHERE h.post_id = posts.id AND h.state = 'waiting') AS gone, is_demo FROM operational.posts WHERE id::text = $1 FOR UPDATE`
        : `SELECT from_id AS account_id, NULL AS room_id, removed AS gone, false AS is_demo FROM operational.shoutouts WHERE id::text = $1 FOR UPDATE`, [ref])).rows[0];
      // a warning says it stays up, so there must be something up; a pause needs a room
      if (step && (!was || was.gone || (told.hours && !was.room_id))) { await client.query('ROLLBACK'); return { ok: false, reason: 'bad_request' }; }
      if (!step) await client.query(kind === 'post' ? 'UPDATE operational.posts SET hidden = true WHERE id::text = $1' : 'UPDATE operational.shoutouts SET removed = true WHERE id::text = $1', [ref]);
      if (!step && kind === 'post') await client.query(`UPDATE operational.post_holds SET state = 'removed', decided_by = $2, decided_at = now() WHERE post_id::text = $1 AND state = 'waiting'`, [ref, moderator.accountId]); // F196
      // already down from another report: he has that notice, and only a new timeout is news
      if (was && !was.is_demo && (await writeNotices(client, { moderatorId: moderator.accountId, reportId, accountId: was.account_id, targetKind: kind, targetRef: ref, roomId: was.room_id, removed: !step && !was.gone, warned: step && !told.hours, ruling: told }))) man = was.account_id;
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(moderator.accountId, 'report.decided', { reportId, decision }); // never the note
  if (about) void tellPause(about, 'open').catch(() => {});
  void import('./report-account').then((m) => m.tellSideClosed(reportId)).catch(() => {}); // F218: imported here, it reads this file too
  if (man) void notify(man, 'System', lines.staffNotice(), reportId, 'staff_notice');
  return { ok: true };
}

/** F5: a second moderator changed the decision, so the post or shoutout is back. Here, beside the only writer that hides one. */
export async function restoreAfterSecondLook(client: PoolClient, kind: string, ref: string): Promise<void> {
  await client.query(kind === 'post' ? 'UPDATE operational.posts SET hidden = false WHERE id = $1' : 'UPDATE operational.shoutouts SET removed = false WHERE id = $1', [ref]);
}

export type DecidedReport = {
  id: string; filedAt: string; kind: TargetKind; ref: string; reason: string | null; isDemo: boolean;
  decision: Decision; decidedAt: string; decidedBy: string | null; note: string;
  /** F179 (MD-23): the room it was in, if any; the pause that came with it; and what a second look said. Never the man's own words to it. */
  room: string | null; pausedUntil: string | null;
  /** F194: it stayed up and he was warned */
  warned: boolean;
  secondLooks: { about: 'removal' | 'timeout' | 'warning'; outcome: 'kept' | 'changed'; at: string; by: string | null; reason: string }[];
};
const DECIDED_CURSOR = /^d([1-9]\d{0,17})\.([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

/**
 * GH2: the moderators' decision log — decided reports only, newest decision first, who (his handle),
 * when, what and the note he wrote. The enforcement queue only: nothing on the distress side is
 * read here. The reporter is never returned, nor any account id. Paged by an opaque keyset cursor
 * (decided_at in microseconds + the report id); a cursor that does not parse is refused.
 */
export async function decidedReports(
  me: { accountId: string; role: string }, opts: { limit?: number; before?: string; room?: string } = {}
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
            r.decision_note, d.handle AS decided_by,
            (extract(epoch FROM r.decided_at) * 1000000)::bigint::text AS k,
            COALESCE(p.account_id::text, m.id::text, x.account_id) AS subject, o.name AS room, x.until_at, COALESCE(x.warned, false) AS warned,
            COALESCE((SELECT json_agg(json_build_object('about', n.kind, 'outcome', l.outcome, 'at', l.decided_at, 'by', b.handle, 'reason', l.outcome_reason) ORDER BY l.decided_at)
               FROM operational.staff_notices n JOIN operational.second_looks l ON l.notice_id = n.id LEFT JOIN operational.accounts b ON b.id = l.decided_by
              WHERE n.derived_from = r.id::text AND l.outcome IS NOT NULL), '[]') AS looks
       FROM operational.reports r
       LEFT JOIN operational.accounts d ON d.id = r.decided_by
       LEFT JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = r.target_ref
       LEFT JOIN operational.accounts m ON r.target_kind = 'member' AND lower(m.handle) = lower(r.target_ref) AND m.created_at <= r.created_at
       LEFT JOIN LATERAL (SELECT min(n.account_id::text) AS account_id, min(n.room_id) AS room_id, max(n.until_at) AS until_at, bool_or(n.kind = 'warning') AS warned FROM operational.staff_notices n WHERE n.derived_from = r.id::text) x ON true
       LEFT JOIN operational.rooms o ON o.id = COALESCE(p.room_id, x.room_id)
      WHERE r.status IN ('kept', 'removed') /* L977: 'care' is not a decision about a man */ AND ($4::text IS NULL OR o.id = $4)
        AND ($1::bigint IS NULL OR ((extract(epoch FROM r.decided_at) * 1000000)::bigint, r.id) < ($1::bigint, $2::uuid))
      ORDER BY (extract(epoch FROM r.decided_at) * 1000000)::bigint DESC, r.id DESC
      LIMIT $3`,
    [at, rid, limit + 1, opts.room ?? null]
  );
  const page = rows.slice(0, limit);
  const items: DecidedReport[] = page.map((r: Record<string, any>) => ({
    id: r.id, filedAt: (r.created_at as Date).toISOString(), kind: r.target_kind, ref: r.target_ref, reason: r.reason,
    isDemo: r.is_demo_target, decision: r.status, decidedAt: (r.decided_at as Date).toISOString(),
    decidedBy: r.decided_by ?? null, note: r.decision_note,
    room: r.room ?? null, pausedUntil: r.until_at ? (r.until_at as Date).toISOString() : null, warned: r.warned,
    secondLooks: (r.looks as DecidedReport['secondLooks']).map((l) => ({ ...l, at: new Date(l.at).toISOString() }))
  }));
  const last = page[page.length - 1] as Record<string, any> | undefined;
  const next = rows.length > limit && last ? `d${last.k}.${last.id}` : null;
  const subjects = page.map((r: Record<string, any>) => r.subject as string | null).filter((x): x is string => !!x);
  return { items, next, subjects };
}

/** F179: the rooms that have a decision in the log, to read one room at a time */
export async function decidedRooms(me: { role: string }): Promise<{ id: string; name: string }[]> {
  if (!MODERATORS.has(me.role)) throw new Error('forbidden');
  return (await getPool('operational').query(
    `SELECT o.id, o.name FROM operational.rooms o WHERE EXISTS (SELECT 1 FROM operational.reports r JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = r.target_ref WHERE r.status IN ('kept', 'removed') AND p.room_id = o.id)
        OR EXISTS (SELECT 1 FROM operational.staff_notices n WHERE n.room_id = o.id AND n.derived_from IS NOT NULL) ORDER BY o.name`)).rows;
}
