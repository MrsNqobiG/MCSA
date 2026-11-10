import { describe, it, expect } from 'vitest';
// @ts-expect-error plain JS core (no types)
import { group, episodesFrom, pairwiseError } from '../../src/lib/server/security/group.js';
// @ts-expect-error plain JS core (no types)
import { watch, mulberry32 } from '../../src/lib/server/security/anomaly.js';
import cfg from '../../config/security-watch.v0.json';

/**
 * S3 (Amendment 01 §4b, approved 10 Nov; L355): attacker grouping. Hand-written single-linkage clustering of attack
 * episodes (what was flagged, and the events behind each flag) into "same source" groups, by pattern: the kind of
 * attack, its speed, its rhythm and when it ran. Test (§4b): synthetic attackers from several sources are grouped
 * correctly, and the result is reported WITH its error rate. A group is a pattern, never proof of one machine or
 * one person (no address or device is stored, by design).
 */
const T0 = Date.UTC(2026, 10, 10);
type Ev = { at: number; kind: string; key: string };

// three synthetic sources, each with its own habit
function source(rng: () => number, kind: string, starts: number[], keys: string[], gapMs: number, jitter: number, n: number): Ev[] {
  const out: Ev[] = [];
  starts.forEach((s, i) => { let t = s; for (let j = 0; j < n; j++) { t += gapMs * (1 + (rng() - 0.5) * jitter); out.push({ at: t, kind, key: keys[i] }); } });
  return out;
}

describe('S3 attacker grouping (synthetic attackers)', () => {
  it('three sources, seven attacks: grouped by pattern, with the error rate reported', () => {
    const rng = mulberry32(11);
    const truth: Record<string, string> = {};
    const A = source(rng, 'login_failed', [T0 + 2 * 3600e3, T0 + 2.3 * 3600e3, T0 + 2.6 * 3600e3], ['S-a1', 'S-a2', 'S-a3'], 10_000, 0.05, 30); // slow, metronome-regular
    const B = source(rng, 'login_failed', [T0 + 14 * 3600e3, T0 + 14.4 * 3600e3], ['S-b1', 'S-b2'], 2_000, 1.6, 60); // fast, ragged
    const C = source(rng, 'decrypt', [T0 + 20 * 3600e3, T0 + 20.5 * 3600e3], ['S-c1', 'S-c2'], 15_000, 0.3, 40); // bulk reads
    for (const k of ['S-a1', 'S-a2', 'S-a3']) truth[k] = 'A';
    for (const k of ['S-b1', 'S-b2']) truth[k] = 'B';
    for (const k of ['S-c1', 'S-c2']) truth[k] = 'C';
    const events = [...A, ...B, ...C];
    const flags = watch(events, cfg, T0 + 864e5);
    const eps = episodesFrom(flags, events, cfg);
    expect(new Set(eps.map((e: { key: string }) => e.key))).toEqual(new Set(Object.keys(truth)));
    const groups = group(eps, cfg);
    const err = pairwiseError(groups, (e: { key: string }) => truth[e.key]);
    console.log(`S3 GROUPING: ${groups.length} groups for 3 synthetic sources; pairwise error ${(err * 100).toFixed(1)}% (${eps.length} episodes)`);
    expect(groups).toHaveLength(3);
    expect(err).toBe(0);
  });

  it('20 seeds with drawn source habits: the error rate is reported and stays low; empty and lone inputs are sound', () => {
    const errs: number[] = [];
    for (let seed = 500; seed < 520; seed++) {
      const rng = mulberry32(seed);
      const truth: Record<string, string> = {};
      const events: Ev[] = [];
      const plan = [
        { kind: 'login_failed', gap: 5_000 + rng() * 10_000, jitter: rng() * 0.2, at: 1 + rng() * 4 },
        { kind: 'login_failed', gap: 1_000 + rng() * 1_000, jitter: 1 + rng(), at: 12 + rng() * 4 },
        { kind: 'decrypt', gap: 10_000 + rng() * 10_000, jitter: rng() * 0.5, at: 19 + rng() * 3 }
      ];
      plan.forEach((p, s) => { const n = 2 + Math.floor(rng() * 2); for (let k = 0; k < n; k++) { const key = `S-${s}${k}`; truth[key] = String(s); events.push(...source(rng, p.kind, [T0 + (p.at + k * 0.3) * 3600e3], [key], p.gap, p.jitter, 40)); } });
      errs.push(pairwiseError(group(episodesFrom(watch(events, cfg, T0 + 864e5), events, cfg), cfg), (e: { key: string }) => truth[e.key]));
    }
    const mean = errs.reduce((a, b) => a + b, 0) / errs.length;
    console.log(`S3 GROUPING over 20 seeds: mean pairwise error ${(mean * 100).toFixed(1)}%, worst ${(Math.max(...errs) * 100).toFixed(1)}%`);
    expect(mean).toBeLessThanOrEqual(0.1);
    expect(group([], cfg)).toEqual([]);
    const lone = source(mulberry32(1), 'login_failed', [T0 + 3600e3], ['S-solo'], 3_000, 0.2, 40);
    expect(group(episodesFrom(watch(lone, cfg, T0 + 864e5), lone, cfg), cfg)).toHaveLength(1);
  });

  it('a hard case is reported, not hidden: two sources with the same kind and similar speed may be merged', () => {
    const rng = mulberry32(9);
    const ev = [...source(rng, 'login_failed', [T0 + 3600e3], ['S-h1'], 3_000, 0.3, 40), ...source(rng, 'login_failed', [T0 + 1.5 * 3600e3], ['S-h2'], 3_300, 0.3, 40)];
    const g = group(episodesFrom(watch(ev, cfg, T0 + 864e5), ev, cfg), cfg);
    const err = pairwiseError(g, (e: { key: string }) => e.key);
    console.log(`S3 HARD CASE (two different sources, same habit): ${g.length} group(s); pairwise error ${(err * 100).toFixed(0)}% — a group is a pattern, never proof of one source`);
    expect(g.length).toBeGreaterThanOrEqual(1);
  });

  it('a group carries references, counts and times only', () => {
    const rng = mulberry32(2);
    const ev = source(rng, 'login_failed', [T0 + 3600e3], ['S-z'], 3_000, 0.2, 40);
    const groups = group(episodesFrom(watch(ev, cfg, T0 + 864e5), ev, cfg), cfg);
    expect(groups.length).toBeGreaterThan(0);
    for (const g of groups) for (const e of g.episodes) expect(Object.keys(e).sort()).toEqual(['count', 'end', 'key', 'kind', 'medianGapMs', 'regularity', 'start']);
  });
});
