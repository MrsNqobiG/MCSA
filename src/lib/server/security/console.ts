import cfg from '../../../../config/security-watch.v0.json';
import { getPool } from '../db';
import { staffRef } from './ref';
import { watch, kindOf, syntheticDay, mulberry32 } from './anomaly';
import { sessionsFrom, trainForest, scoreSessions, LABEL, type Forest } from './iforest';
import type { Ev, Flag, WatchCfg } from './types';
import type { ResponseIn } from './explain';
import { episodesFrom, group } from './group';
import { explain } from './explain';

/**
 * The security console's data (/admin/security): S1 flags, S2 flags (labelled "learned model, synthetic"), S3 groups
 * and the S4 timeline, for the last 24 hours. It reads the audit log's METADATA only — who (as a keyed staff
 * reference), what kind of event, when (a replayed event's original time, meta->>'originalAt', L395) — never any other
 * part of `meta`, never a reason, never content. Nothing here acts: S5's fixed
 * rules act, and a person reads this.
 * S2's forest is trained on synthetic days only (no real traffic has ever trained it), and then scores today's real
 * sessions. Its flags say so.
 */
const CFG = cfg as unknown as WatchCfg; // the JSON's extra notes (_why, notMeasured) are not part of the watcher's shape
/** L398 (operator 30 Nov: "Yes, watch member attempts"): refused staff-page tries are watched for EVERY signed-in account. */
const REFUSAL_TYPES = (CFG.kinds as Record<string, string[]>).staff_refused ?? [];
const COUNT_TYPE = 'staff.area_refused_more';
/** At most this many members' single refused tries are read per load (accounts are free), newest first. */
const MEMBER_REFUSAL_MAX = 50_000;
/** At most this many hourly count lines per load. */
const COUNT_LINES_MAX = 2_000;
/**
 * Staff, for the console: a moderator, an admin, or an expert who is verified or was EVER verified (L398 gate: an expert
 * declined after suspicious activity, or declined then resubmitted, keeps his past events in view). A pending expert who
 * was never verified is not staff (anyone can open one).
 */
const STAFF_SQL = `(a.role IN ('moderator', 'admin') OR (a.role = 'expert' AND (a.expert_status = 'verified'
  OR EXISTS (SELECT 1 FROM operational.verification_decisions d WHERE d.account_id = a.id AND d.decision = 'verified'))))`;
export async function staffAccountIds(ids?: string[]): Promise<string[]> {
  const op = getPool('operational');
  if (!ids) return (await op.query(`SELECT a.id::text AS id FROM operational.accounts a WHERE ${STAFF_SQL}`)).rows.map((r) => String(r.id).toLowerCase());
  const out: string[] = [];
  for (let i = 0; i < ids.length; i += 5000)
    for (const r of (await op.query(`SELECT a.id::text AS id FROM operational.accounts a WHERE a.id = ANY($1::uuid[]) AND ${STAFF_SQL}`, [ids.slice(i, i + 5000)])).rows) out.push(String(r.id).toLowerCase());
  return out;
}
const RESPONSE_TYPES = ['lockdown.started', 'lockdown.unlock_vote', 'lockdown.ended', 'decrypt.held', 'decrypt.released'];

let forest: Forest | null = null;
function syntheticForest(): Forest {
  if (!forest) {
    const T0 = Date.UTC(2026, 10, 1);
    const days = [1, 2, 3, 4, 5].flatMap((s) => syntheticDay(mulberry32(100 + s), T0 - s * 864e5, { staff: 12 }));
    forest = trainForest(sessionsFrom(days, CFG), CFG, mulberry32(9));
  }
  return forest;
}

const MAX_ROWS_PER_SOURCE = 20_000;   // per account and event type; a flood is cut here and the page says so
// review history: a 30 s cache here once showed a timeline from before a lockdown ended (L358). The page is rare and the
// query is bounded (indexes on audit.log(at) and (event_type, actor, at), migration 0040; a per-source row cap), so every
// load is fresh: a security console must never lag.
export async function securityOverview(now = Date.now(), { maxRowsPerSource = MAX_ROWS_PER_SOURCE, memberRefusalMax = MEMBER_REFUSAL_MAX } = {}) {
  return compute(now, maxRowsPerSource, memberRefusalMax);
}

/** Kept for the callers that cleared the old cache; there is no cache now. */
export function forgetOverview(): void {}
/** Tests only. */
export const _forgetCache = forgetOverview;

async function compute(now: number, maxRows: number, memberRefusalMax: number) {
  const types = Object.values(CFG.kinds).flat();
  // L395 (gate CORR-A/SEC-1/ARCH-3): "staff" is a VERIFIED expert, a moderator or an admin (anyone can open a pending
  // expert account). The cut is per source, newest first within (event type, account): one account's flood of one kind,
  // even a real staff member's, can never push another account's events, or another kind, out of view. A replayed event
  // counts at its ORIGINAL time (it may have been written to the log long after it happened); the window filter keeps
  // the index on `at` usable because a replay is always written after the moment it records. Reads meta->>'originalAt'
  // and, for an hourly refusal count only, meta->>'count' and meta->>'to' (L398/L401); never any other part of meta.
  const staffIds = await staffAccountIds();
  const watchTypes = types.filter((t) => t !== COUNT_TYPE);
  const window = [now - 25 * 3600e3, now];
  const WHERE_TIME = `at > to_timestamp($1 / 1000.0) AND COALESCE((meta->>'originalAt')::timestamptz, at) > to_timestamp($1 / 1000.0) AND at <= to_timestamp($2 / 1000.0)`;
  // 1. staff accounts' watched events, and the lockdown/hold responses: cut per (event type, account)
  const rows = (await getPool('audit').query(
    `SELECT actor, event_type, t AS at, n FROM (
       SELECT actor, event_type, COALESCE((meta->>'originalAt')::timestamptz, at) AS t,
              ROW_NUMBER() OVER (PARTITION BY event_type, actor ORDER BY COALESCE((meta->>'originalAt')::timestamptz, at) DESC) AS n
         FROM audit.log
        WHERE ${WHERE_TIME} AND ((event_type = ANY($3) AND actor = ANY($5)) OR event_type = ANY($6))
     ) x WHERE n <= $4 + 1 ORDER BY t DESC`,
    [...window, watchTypes, maxRows, staffIds, RESPONSE_TYPES])).rows;
  // 2. L398/L401 (operator 30 Nov, "Yes, watch member attempts"): every OTHER signed-in account's single refused tries.
  // Accounts are free, so besides the per-account cut there is one overall cut, newest first (MEMBER_REFUSAL_MAX)
  const memberRows = (await getPool('audit').query(
    `SELECT actor, event_type, t AS at, n FROM (
       SELECT actor, event_type, COALESCE((meta->>'originalAt')::timestamptz, at) AS t,
              ROW_NUMBER() OVER (PARTITION BY actor ORDER BY COALESCE((meta->>'originalAt')::timestamptz, at) DESC) AS n
         FROM audit.log
        WHERE ${WHERE_TIME} AND event_type = 'staff.area_refused' AND NOT (actor = ANY($3))
     ) x WHERE n <= $4 + 1 ORDER BY t DESC LIMIT $5`,
    [...window, staffIds, maxRows, memberRefusalMax + 1])).rows;
  // 3. hourly count entries: shown as their own lines (N more in that hour, counted, not timed), NEVER as timed events:
  // a count spread on one instant would be a burst that never happened (L401 gate). Reads meta count and to only.
  const countRows = (await getPool('audit').query(
    `SELECT actor, (meta->>'count')::int AS c, (meta->>'to')::timestamptz AS upto
       FROM audit.log WHERE ${WHERE_TIME} AND event_type = '${COUNT_TYPE}' ORDER BY id DESC LIMIT $3`,
    [...window, COUNT_LINES_MAX + 1])).rows;
  const truncated = rows.some((r) => Number(r.n) > maxRows) || memberRows.length > memberRefusalMax || memberRows.some((r) => Number(r.n) > maxRows) || countRows.length > COUNT_LINES_MAX;
  const kept = [...rows.filter((r) => Number(r.n) <= maxRows), ...memberRows.slice(0, memberRefusalMax).filter((r) => Number(r.n) <= maxRows)];
  // review fix: STAFF only. A man's own sign-ins or data download are never watched (Amendment 01 §4d). The one
  // exception, by operator decision (30 Nov): his refused tries at staff pages, which any account is watched for
  const refOf = new Map<string, string>(); // one keyed reference per account, computed once (L401 gate)
  const ref = (a: string) => { let r = refOf.get(a); if (!r) { r = staffRef(a); refOf.set(a, r); } return r; };
  const events: Ev[] = [];
  const responses: ResponseIn[] = [];
  for (const r of kept) {
    const at = (r.at as Date).getTime();
    const actor = String(r.actor);
    if (actor.startsWith('system')) { if (RESPONSE_TYPES.includes(r.event_type)) responses.push({ at, type: r.event_type, ref: null, count: 0 }); continue; }
    if (RESPONSE_TYPES.includes(r.event_type)) { responses.push({ at, type: r.event_type, ref: ref(actor), count: 0 }); continue; }
    const kind = kindOf(CFG, r.event_type);
    if (kind) events.push({ at, kind, key: ref(actor) });
  }
  let counted = 0;
  for (const r of countRows.slice(0, COUNT_LINES_MAX)) {
    const n = Number(r.c) || 0;
    counted += n;
    const actor = String(r.actor);
    const sharedEntry = actor.startsWith('system');
    responses.push({ at: r.upto ? (r.upto as Date).getTime() : now, type: sharedEntry ? 'refusal.counted_shared' : 'refusal.counted', ref: sharedEntry ? null : ref(actor), count: n });
  }
  const s1: Flag[] = watch(events, CFG, now);
  const s2: Flag[] = scoreSessions(syntheticForest(), sessionsFrom(events.filter((e) => e.at > now - 24 * 3600e3), CFG), CFG);
  const groups = group(episodesFrom(s1, events, CFG), CFG);
  const sameSource = groups.filter((g) => g.episodes.length > 1).map((g) => ({ at: g.episodes[0].start, type: 'group.same_source', ref: g.group, count: g.episodes.length }));
  const timeline = explain([...s1, ...s2], [...responses, ...sameSource]);
  return {
    windowHours: 24, events: events.length, counted, truncated,
    s1: s1.map((f) => ({ ...f, at: new Date(f.at).toISOString() })),
    s2: s2.map((f) => ({ ...f, at: new Date(f.at).toISOString() })), s2Label: LABEL as string,
    groups: groups.map((g) => ({ group: g.group, episodes: g.episodes.map((e) => ({ key: e.key, kind: e.kind, count: e.count, start: new Date(e.start).toISOString() })) })),
    timeline: timeline.reverse().slice(0, 100).map((l) => ({ ...l, at: new Date(l.at).toISOString() })),
    notMeasured: cfg.notMeasured as Record<string, string>
  };
}
