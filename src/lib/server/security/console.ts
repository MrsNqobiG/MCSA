import cfg from '../../../../config/security-watch.v0.json';
import { getPool } from '../db';
import { staffRef } from './ref';
// @ts-expect-error plain JS core (no types)
import { watch, kindOf, syntheticDay, mulberry32 } from './anomaly.js';
// @ts-expect-error plain JS core (no types)
import { sessionsFrom, trainForest, scoreSessions, LABEL } from './iforest.js';
// @ts-expect-error plain JS core (no types)
import { episodesFrom, group } from './group.js';
// @ts-expect-error plain JS core (no types)
import { explain } from './explain.js';

/**
 * The security console's data (/admin/security): S1 flags, S2 flags (labelled "learned model, synthetic"), S3 groups
 * and the S4 timeline, for the last 24 hours. It reads the audit log's METADATA only — who (as a keyed staff
 * reference), what kind of event, when — never `meta`, never a reason, never content. Nothing here acts: S5's fixed
 * rules act, and a person reads this.
 * S2's forest is trained on synthetic days only (no real traffic has ever trained it), and then scores today's real
 * sessions. Its flags say so.
 */
type Flag = { at: number; key: string; kind: string; method: string; value: number; limit: number };
const RESPONSE_TYPES = ['lockdown.started', 'lockdown.unlock_vote', 'lockdown.ended', 'decrypt.held', 'decrypt.released'];

let forest: unknown = null;
function syntheticForest() {
  if (!forest) {
    const T0 = Date.UTC(2026, 10, 1);
    const days = [1, 2, 3, 4, 5].flatMap((s) => syntheticDay(mulberry32(100 + s), T0 - s * 864e5, { staff: 12 }));
    forest = trainForest(sessionsFrom(days, cfg), cfg, mulberry32(9));
  }
  return forest;
}

const MAX_ROWS = 200_000;   // a flood is cut here and the page says so
const CACHE_MS = 30_000;    // several admins on the page do not each scan the log
let cached: { at: number; now: number; value: Awaited<ReturnType<typeof compute>> } | null = null;

export async function securityOverview(now = Date.now()) {
  if (cached && Date.now() - cached.at < CACHE_MS && Math.abs(cached.now - now) < CACHE_MS) return cached.value;
  const value = await compute(now);
  cached = { at: Date.now(), now, value };
  return value;
}

/** A lockdown started or ended: the next page load must not show the cached timeline from before it. */
export function forgetOverview(): void { cached = null; }
/** Tests only. */
export const _forgetCache = forgetOverview;

async function compute(now: number) {
  const types = Object.values(cfg.kinds).flat();
  const rows = (await getPool('audit').query(
    `SELECT actor, event_type, at FROM audit.log WHERE at > to_timestamp($1 / 1000.0) AND at <= to_timestamp($2 / 1000.0) AND event_type = ANY($3) LIMIT $4`,
    [now - 25 * 3600e3, now, [...types, ...RESPONSE_TYPES], MAX_ROWS + 1])).rows;
  const truncated = rows.length > MAX_ROWS;
  // review fix: STAFF only. A man's own sign-ins or data download are never watched (Amendment 01 §4d)
  const actors = [...new Set(rows.map((r) => String(r.actor)).filter((a) => /^[0-9a-f-]{36}$/i.test(a)))];
  const staff = new Set<string>();
  for (let i = 0; i < actors.length; i += 5000) {
    for (const r of (await getPool('operational').query(`SELECT id::text AS id FROM operational.accounts WHERE id = ANY($1::uuid[]) AND role IN ('expert', 'moderator', 'admin')`, [actors.slice(i, i + 5000)])).rows) staff.add(String(r.id).toLowerCase());
  }
  const events = [];
  const responses = [];
  for (const r of rows.slice(0, MAX_ROWS)) {
    const at = (r.at as Date).getTime();
    const actor = String(r.actor);
    const isSystem = actor.startsWith('system');
    if (RESPONSE_TYPES.includes(r.event_type)) { responses.push({ at, type: r.event_type, ref: isSystem ? null : staffRef(actor), count: 0 }); continue; }
    if (!staff.has(actor.toLowerCase())) continue;
    const kind = kindOf(cfg, r.event_type);
    if (kind) events.push({ at, kind, key: staffRef(actor) });
  }
  const s1: Flag[] = watch(events, cfg, now);
  const s2: Flag[] = scoreSessions(syntheticForest(), sessionsFrom(events.filter((e) => e.at > now - 24 * 3600e3), cfg), cfg);
  const groups = group(episodesFrom(s1, events, cfg), cfg) as { group: string; episodes: { key: string; kind: string; start: number; end: number; count: number }[] }[];
  const sameSource = groups.filter((g) => g.episodes.length > 1).map((g) => ({ at: g.episodes[0].start, type: 'group.same_source', ref: g.group, count: g.episodes.length }));
  const timeline = explain([...s1, ...s2], [...responses, ...sameSource]) as { at: number; what: string; touched: string; stillSafe: string; next: string }[];
  return {
    windowHours: 24, events: events.length, truncated,
    s1: s1.map((f) => ({ ...f, at: new Date(f.at).toISOString() })),
    s2: s2.map((f) => ({ ...f, at: new Date(f.at).toISOString() })), s2Label: LABEL as string,
    groups: groups.map((g) => ({ group: g.group, episodes: g.episodes.map((e) => ({ key: e.key, kind: e.kind, count: e.count, start: new Date(e.start).toISOString() })) })),
    timeline: timeline.reverse().slice(0, 100).map((l) => ({ ...l, at: new Date(l.at).toISOString() })),
    notMeasured: cfg.notMeasured as Record<string, string>
  };
}
