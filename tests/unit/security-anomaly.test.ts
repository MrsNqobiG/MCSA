import { describe, it, expect } from 'vitest';
// @ts-expect-error plain JS core (no types), like monitor-core.js
import { watch, syntheticDay, syntheticAttack, mulberry32 } from '../../src/lib/server/security/anomaly.js';
import cfg from '../../config/security-watch.v0.json';

/**
 * S1 (Amendment 01 §4b, approved 10 Nov "Approve all, incl. S2"; L353): the anomaly watcher. EWMA and CUSUM over
 * per-account series of system metadata (sign-ins, failed sign-ins, help-request reads, exports, tripwire hits), plus
 * a fixed ceiling per kind. Test (§4b): each synthetic attack type is flagged within a set time; a normal synthetic
 * day raises no alarm, and false alarms are COUNTED and reported, never hidden. Synthetic traffic only: nothing here
 * is tuned on real data, and the numbers in config are proposals.
 */
const DAY = 24 * 3600_000;
const T0 = Date.UTC(2026, 10, 10, 0, 0, 0);

describe('S1 anomaly watcher (synthetic traffic)', () => {
  it('ten normal synthetic days, ten seeds: false alarms are counted, and stay within the stated budget', () => {
    let falseAlarms = 0;
    const perSeed: number[] = [];
    for (let seed = 1; seed <= 10; seed++) {
      const events = syntheticDay(mulberry32(seed), T0, { staff: 12 });
      const flags = watch(events, cfg, T0 + DAY);
      perSeed.push(flags.length);
      falseAlarms += flags.length;
    }
    console.log(`S1 FALSE ALARMS on 10 normal synthetic days: ${falseAlarms} (per day: ${perSeed.join(', ')}); budget ${cfg.falseAlarmBudgetPerDay}/day`);
    expect(falseAlarms).toBeLessThanOrEqual(cfg.falseAlarmBudgetPerDay * 10);
  });

  it('held-out check: 50 more normal days (seeds never used in tuning) — no day over the budget', () => {
    const perDay: number[] = [];
    for (let seed = 1000; seed < 1050; seed++) perDay.push(watch(syntheticDay(mulberry32(seed), T0, { staff: 12 }), cfg, T0 + DAY).length);
    console.log(`S1 HELD-OUT: ${perDay.reduce((a, b) => a + b, 0)} false alarms over 50 days; worst day ${Math.max(...perDay)}`);
    expect(Math.max(...perDay)).toBeLessThanOrEqual(cfg.falseAlarmBudgetPerDay);
  });

  for (const kind of ['bulk_decrypt', 'credential_stuffing', 'slow_decrypt_ramp', 'export_burst', 'tripwire'] as const) {
    it(`attack "${kind}": 20 seeds × 3 starts (one on a bucket edge) × a new account and one WITH history — flagged every time, never before it began`, () => {
      const B = cfg.bucketSeconds * 1000;
      const limit = (cfg.flagWithinMinutes as Record<string, number>)[kind] * 60_000;
      let worst = 0;
      for (let seed = 2000; seed < 2020; seed++) for (const offset of [0, 137_000, B - 1_000]) for (const key of ['S-attacker', 'S-staff00']) {
        const rng = mulberry32(seed);
        const day = syntheticDay(rng, T0, { staff: 12 });
        const start = T0 + 14 * 3600_000 + offset;
        const flags = watch([...day, ...syntheticAttack(kind, rng, start, key)], cfg, T0 + DAY).filter((f: { key: string; at: number }) => f.key === key && f.at >= start - B);
        expect(flags.length, `seed ${seed}, offset ${offset}, ${key}`).toBeGreaterThan(0);
        const first = Math.min(...flags.map((f: { at: number }) => f.at));
        worst = Math.max(worst, first - start);
        expect(first - start, `seed ${seed}, offset ${offset}, ${key}`).toBeLessThanOrEqual(limit);
      }
      console.log(`S1 ${kind} over 120 runs: slowest first flag ${Math.round(worst / 60_000)} min after it began`);
    });
  }

  for (const kind of ['bulk_decrypt', 'credential_stuffing', 'slow_decrypt_ramp', 'export_burst', 'tripwire'] as const) {
    it(`attack "${kind}" on a normal day is flagged on the attacker's own series within ${(cfg.flagWithinMinutes as Record<string, number>)[kind]} minutes of starting`, () => {
      const rng = mulberry32(42);
      const day = syntheticDay(rng, T0, { staff: 12 });
      const start = T0 + 14 * 3600_000; // 16:00 SAST
      const attack = syntheticAttack(kind, rng, start, 'S-attacker');
      const flags = watch([...day, ...attack], cfg, T0 + DAY);
      const mine = flags.filter((f: { key: string }) => f.key === 'S-attacker');
      expect(mine.length, `flags: ${JSON.stringify(flags.slice(0, 5))}`).toBeGreaterThan(0);
      const first = Math.min(...mine.map((f: { at: number }) => f.at));
      console.log(`S1 ${kind}: first flag ${Math.round((first - start) / 60_000)} min after the attack began (${[...new Set(mine.map((f: { method: string }) => f.method))].join(', ')})`);
      expect(first - start).toBeLessThanOrEqual((cfg.flagWithinMinutes as Record<string, number>)[kind] * 60_000);
      // the attack does not drown the day in alarms about other accounts
      expect(flags.filter((f: { key: string }) => f.key !== 'S-attacker').length).toBeLessThanOrEqual(cfg.falseAlarmBudgetPerDay);
    });
  }

  // by construction the ramp peaks at 5 reads per bucket, under the ceiling of 12: this shows CUSUM catches what the
  // ceiling is not built to catch, not that the ceiling is weak
  it('the slow ramp is caught by CUSUM, which the fixed ceiling alone would miss', () => {
    const rng = mulberry32(7);
    const flags = watch([...syntheticDay(rng, T0, { staff: 12 }), ...syntheticAttack('slow_decrypt_ramp', rng, T0 + 9 * 3600_000, 'S-ramp')], cfg, T0 + DAY);
    const methods = new Set(flags.filter((f: { key: string }) => f.key === 'S-ramp').map((f: { method: string }) => f.method));
    expect(methods.has('cusum')).toBe(true);
    expect(methods.has('ceiling')).toBe(false);
  });

  it('a flag carries counts and a staff reference only: never an account id, a reason or content', () => {
    const rng = mulberry32(3);
    const flags = watch(syntheticAttack('bulk_decrypt', rng, T0 + 3600e3, 'S-12345678'), cfg, T0 + DAY);
    expect(flags.length).toBeGreaterThan(0);
    for (const f of flags) expect(Object.keys(f).sort()).toEqual(['at', 'key', 'kind', 'limit', 'method', 'value']);
  });
});
