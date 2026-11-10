/**
 * S3 — attacker grouping (Amendment 01 §4b; approved 10 Nov). Hand-written, no dependency.
 *
 * An EPISODE is one flagged burst on one account's series: its kind, when it began and ended, how many events, the
 * median gap between them and how regular that gap is (coefficient of variation). Episodes are joined by
 * single-linkage clustering when their patterns are close: same kind, similar speed, similar rhythm, not too far
 * apart in time. A group is "probably the same source" by PATTERN. No address, device or browser is stored (by design),
 * so a group is never proof of one machine or one person; the explainer (S4) says so.
 * Weights and the threshold are proposals tuned on synthetic attackers only (config/security-watch.v0.json, "group").
 */
import type { Ev, Flag, WatchCfg } from './types';

export type Episode = { key: string; kind: string; start: number; end: number; count: number; medianGapMs: number; regularity: number };
export type Group = { group: string; episodes: Episode[] };

const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };

/** Episodes behind the burst flags (ceiling or EWMA), from the events of that account and kind around each flag. */
export function episodesFrom(flags: Flag[], events: Ev[], cfg: WatchCfg): Episode[] {
  const B = cfg.bucketSeconds * 1000;
  const span = (cfg.group?.episodeBuckets ?? 12) * B;
  const seen = new Set<string>();
  const out: Episode[] = [];
  for (const f of flags) {
    if (f.method === 'cusum' && flags.some((g) => g.key === f.key && g.kind === f.kind && g.method !== 'cusum')) continue;
    const id = f.key + '|' + f.kind;
    if (seen.has(id)) continue;
    seen.add(id);
    const times = events.filter((e) => e.key === f.key && e.kind === f.kind && e.at >= f.at - span && e.at <= f.at + span).map((e) => e.at).sort((a, b) => a - b);
    if (times.length < 2) continue;
    const gaps = times.slice(1).map((t, i) => t - times[i]);
    const m = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const sd = Math.sqrt(gaps.reduce((a, g) => a + (g - m) ** 2, 0) / gaps.length);
    out.push({ key: f.key, kind: f.kind, start: times[0], end: times[times.length - 1], count: times.length, medianGapMs: Math.round(median(gaps)), regularity: m ? Math.round((sd / m) * 100) / 100 : 0 });
  }
  return out;
}

/** Distance between two episodes' patterns (0 = identical). */
export function distance(a: Episode, b: Episode, cfg: WatchCfg): number {
  const w = cfg.group?.weights ?? { kind: 10, speed: 1, rhythm: 2, hours: 0.15 };
  if (a.kind !== b.kind) return w.kind;
  const speed = Math.abs(Math.log((a.medianGapMs + 1) / (b.medianGapMs + 1)));
  const rhythm = Math.abs(a.regularity - b.regularity);
  const hours = Math.max(0, Math.max(a.start, b.start) - Math.min(a.end, b.end)) / 3600e3;
  return w.speed * speed + w.rhythm * rhythm + w.hours * hours;
}

/** Single-linkage clusters under the threshold. */
export function group(episodes: Episode[], cfg: WatchCfg): Group[] {
  const th = cfg.group?.threshold ?? 1;
  const parent = episodes.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < episodes.length; i++) for (let j = i + 1; j < episodes.length; j++) if (distance(episodes[i], episodes[j], cfg) <= th) parent[find(i)] = find(j);
  const byRoot = new Map<number, Episode[]>();
  episodes.forEach((e, i) => { const r = find(i); const list = byRoot.get(r) ?? []; list.push(e); byRoot.set(r, list); });
  return [...byRoot.values()].map((eps, i) => ({ group: 'G' + (i + 1), episodes: eps.sort((a, b) => a.start - b.start) })).sort((a, b) => a.episodes[0].start - b.episodes[0].start);
}

/** Share of episode PAIRS put on the wrong side (together when apart in truth, or apart when together). */
export function pairwiseError(groups: Group[], truthOf: (e: Episode) => string): number {
  const items = groups.flatMap((g) => g.episodes.map((e) => ({ g: g.group, t: truthOf(e) })));
  let wrong = 0, pairs = 0;
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { pairs++; if ((items[i].g === items[j].g) !== (items[i].t === items[j].t)) wrong++; }
  return pairs ? wrong / pairs : 0;
}
