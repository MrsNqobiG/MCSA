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
 * reference), what kind of event, when — never `meta`, never a reason, never content. Nothing here acts: S5's fixed
 * rules act, and a person reads this.
 * S2's forest is trained on synthetic days only (no real traffic has ever trained it), and then scores today's real
 * sessions. Its flags say so.
 */
const CFG = cfg as unknown as WatchCfg; // the JSON's extra notes (_why, notMeasured) are not part of the watcher's shape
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

const MAX_ROWS = 200_000;   // a flood is cut here and the page says so
// review history: a 30 s cache here once showed a timeline from before a lockdown ended (L358). The page is rare and the
// query is bounded (index on audit.log(at), MAX_ROWS), so every load is fresh: a security console must never lag.
export async function securityOverview(now = Date.now()) {
  return compute(now);
}

/** Kept for the callers that cleared the old cache; there is no cache now. */
export function forgetOverview(): void {}
/** Tests only. */
export const _forgetCache = forgetOverview;

async function compute(now: number) {
  const types = Object.values(CFG.kinds).flat();
  // L380 gate (CORR-2): members can now write a watched event (staff.area_refused) without limit, so the staff filter runs
  // IN the query, before the cut, and the newest rows are kept: a member's flood can never push staff events out
  const staffIds = (await getPool('operational').query(`SELECT id::text AS id FROM operational.accounts WHERE role IN ('expert', 'moderator', 'admin')`)).rows.map((r) => String(r.id));
  const rows = (await getPool('audit').query(
    `SELECT actor, event_type, at FROM audit.log WHERE at > to_timestamp($1 / 1000.0) AND at <= to_timestamp($2 / 1000.0)
        AND ((event_type = ANY($3) AND actor = ANY($5)) OR event_type = ANY($6)) ORDER BY at DESC LIMIT $4`,
    [now - 25 * 3600e3, now, types, MAX_ROWS + 1, staffIds, RESPONSE_TYPES])).rows;
  const truncated = rows.length > MAX_ROWS;
  // review fix: STAFF only. A man's own sign-ins or data download are never watched (Amendment 01 §4d)
  const actors = [...new Set(rows.map((r) => String(r.actor)).filter((a) => /^[0-9a-f-]{36}$/i.test(a)))];
  const staff = new Set<string>();
  for (let i = 0; i < actors.length; i += 5000) {
    for (const r of (await getPool('operational').query(`SELECT id::text AS id FROM operational.accounts WHERE id = ANY($1::uuid[]) AND role IN ('expert', 'moderator', 'admin')`, [actors.slice(i, i + 5000)])).rows) staff.add(String(r.id).toLowerCase());
  }
  const events: Ev[] = [];
  const responses: ResponseIn[] = [];
  for (const r of rows.slice(0, MAX_ROWS)) {
    const at = (r.at as Date).getTime();
    const actor = String(r.actor);
    const isSystem = actor.startsWith('system');
    if (RESPONSE_TYPES.includes(r.event_type)) { responses.push({ at, type: r.event_type, ref: isSystem ? null : staffRef(actor), count: 0 }); continue; }
    if (!staff.has(actor.toLowerCase())) continue;
    const kind = kindOf(CFG, r.event_type);
    if (kind) events.push({ at, kind, key: staffRef(actor) });
  }
  const s1: Flag[] = watch(events, CFG, now);
  const s2: Flag[] = scoreSessions(syntheticForest(), sessionsFrom(events.filter((e) => e.at > now - 24 * 3600e3), CFG), CFG);
  const groups = group(episodesFrom(s1, events, CFG), CFG);
  const sameSource = groups.filter((g) => g.episodes.length > 1).map((g) => ({ at: g.episodes[0].start, type: 'group.same_source', ref: g.group, count: g.episodes.length }));
  const timeline = explain([...s1, ...s2], [...responses, ...sameSource]);
  return {
    windowHours: 24, events: events.length, truncated,
    s1: s1.map((f) => ({ ...f, at: new Date(f.at).toISOString() })),
    s2: s2.map((f) => ({ ...f, at: new Date(f.at).toISOString() })), s2Label: LABEL as string,
    groups: groups.map((g) => ({ group: g.group, episodes: g.episodes.map((e) => ({ key: e.key, kind: e.kind, count: e.count, start: new Date(e.start).toISOString() })) })),
    timeline: timeline.reverse().slice(0, 100).map((l) => ({ ...l, at: new Date(l.at).toISOString() })),
    notMeasured: cfg.notMeasured as Record<string, string>
  };
}
