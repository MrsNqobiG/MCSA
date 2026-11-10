import { describe, it, expect } from 'vitest';
// @ts-expect-error plain JS core (no types)
import { sessionsFrom, trainForest, scoreSessions, LABEL } from '../../src/lib/server/security/iforest.js';
// @ts-expect-error plain JS core (no types)
import { watch, syntheticDay, syntheticAttack, mulberry32 } from '../../src/lib/server/security/anomaly.js';
import cfg from '../../config/security-watch.v0.json';

/**
 * S2 (Amendment 01 §4b; the operator, 10 Nov: "Approve all, incl. S2" — it only flags, never acts, never on the crisis
 * path, synthetic staging only; L356): the unusual-session detector. A small HAND-WRITTEN isolation forest (no
 * dependency) over per-session features (the mix of kinds, how many, the hour). Labelled "learned model, synthetic".
 * Test (§4b): as S1, plus a comparison with S1 alone — does it add anything? The answer is printed with its numbers,
 * whatever it is.
 */
const T0 = Date.UTC(2026, 10, 10);
const DAY = 864e5;

describe('S2 unusual-session detector (isolation forest, learned model, synthetic)', () => {
  const trainDays = [1, 2, 3, 4, 5].flatMap((s) => syntheticDay(mulberry32(100 + s), T0 - s * DAY, { staff: 12 }));
  const forest = trainForest(sessionsFrom(trainDays, cfg), cfg, mulberry32(9));

  it('is labelled as a learned model trained on synthetic data, and only ever flags', () => {
    expect(LABEL).toBe('learned model, synthetic');
    const flags = scoreSessions(forest, sessionsFrom(syntheticAttack('bulk_decrypt', mulberry32(1), T0 + 3600e3, 'S-x'), cfg), cfg);
    expect(flags.length).toBeGreaterThan(0);
    for (const f of flags) expect(Object.keys(f).sort()).toEqual(['at', 'key', 'kind', 'limit', 'method', 'value']);
    for (const f of flags) expect(f.method).toBe('iforest');
  });

  it('an ordinary night: one on-call sign-in and two reads at 02:00 SAST is NOT unusual (night shifts are normal)', () => {
    const ev = [{ at: T0, kind: 'login', key: 'S-n' }, { at: T0 + 600e3, kind: 'decrypt', key: 'S-n' }, { at: T0 + 1200e3, kind: 'decrypt', key: 'S-n' }];
    expect(scoreSessions(forest, sessionsFrom(ev, cfg), cfg)).toEqual([]);
  });

  it('held-out: 30 normal days on seeds never used to train or tune — no day over the budget', () => {
    const perDay: number[] = [];
    for (let s = 3000; s < 3030; s++) perDay.push(scoreSessions(forest, sessionsFrom(syntheticDay(mulberry32(s), T0, { staff: 12 }), cfg), cfg).length);
    console.log(`S2 HELD-OUT: ${perDay.reduce((a, b) => a + b, 0)} false alarms over 30 days; worst day ${Math.max(...perDay)}`);
    expect(Math.max(...perDay)).toBeLessThanOrEqual(cfg.iforest.falseAlarmBudgetPerDay);
  });

  it('what S2 adds: the low-volume night session S1 misses, on 10 seeds', () => {
    let s2Only = 0;
    for (let seed = 4000; seed < 4010; seed++) {
      const rng = mulberry32(seed);
      const day = syntheticDay(rng, T0, { staff: 12 });
      const attack = syntheticAttack('night_mix', rng, T0 + 3600e3, 'S-attacker');
      const s1 = watch([...day, ...attack], cfg, T0 + DAY).some((f: { key: string }) => f.key === 'S-attacker');
      const s2 = scoreSessions(forest, sessionsFrom([...day, ...attack], cfg), cfg).some((f: { key: string }) => f.key === 'S-attacker');
      if (s2 && !s1) s2Only++;
    }
    console.log(`S2 ADDS: night_mix flagged by S2 and missed by S1 on ${s2Only} of 10 seeds`);
    expect(s2Only).toBeGreaterThanOrEqual(8);
  });

  it('ten normal synthetic days: false alarms counted and within budget', () => {
    let fa = 0;
    for (let s = 1; s <= 10; s++) fa += scoreSessions(forest, sessionsFrom(syntheticDay(mulberry32(s), T0, { staff: 12 }), cfg), cfg).length;
    console.log(`S2 FALSE ALARMS on 10 normal synthetic days: ${fa}; budget ${cfg.iforest.falseAlarmBudgetPerDay}/day`);
    expect(fa).toBeLessThanOrEqual(cfg.iforest.falseAlarmBudgetPerDay * 10);
  });

  it('flags the bursts S1 flags, and the comparison with S1 alone is reported', () => {
    const rows: string[] = [];
    let s1Only = 0, s2Only = 0, both = 0;
    for (const kind of ['bulk_decrypt', 'credential_stuffing', 'export_burst', 'slow_decrypt_ramp', 'night_mix'] as const) {
      const rng = mulberry32(42);
      const day = syntheticDay(rng, T0, { staff: 12 });
      const start = kind === 'night_mix' ? T0 + 1 * 3600e3 : T0 + 14 * 3600e3;
      const attack = syntheticAttack(kind, rng, start, 'S-attacker');
      const s1 = watch([...day, ...attack], cfg, T0 + DAY).some((f: { key: string }) => f.key === 'S-attacker');
      const s2 = scoreSessions(forest, sessionsFrom([...day, ...attack], cfg), cfg).some((f: { key: string }) => f.key === 'S-attacker');
      rows.push(`${kind}: S1 ${s1 ? 'flagged' : 'missed'}, S2 ${s2 ? 'flagged' : 'missed'}`);
      if (s1 && s2) both++; else if (s1) s1Only++; else if (s2) s2Only++;
      if (['bulk_decrypt', 'credential_stuffing', 'export_burst'].includes(kind)) expect(s2, kind).toBe(true);
    }
    console.log(`S2 vs S1: ${rows.join('; ')}. Both ${both}, S1 only ${s1Only}, S2 only ${s2Only}.`);
  });
});
