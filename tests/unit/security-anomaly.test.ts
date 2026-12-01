import { describe, it, expect } from 'vitest';
import { watch, syntheticDay, syntheticAttack, mulberry32 } from '../../src/lib/server/security/anomaly';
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
      const limit = (cfg.flagWithinMinutes as unknown as Record<string, number>)[kind] * 60_000;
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
    it(`attack "${kind}" on a normal day is flagged on the attacker's own series within ${(cfg.flagWithinMinutes as unknown as Record<string, number>)[kind]} minutes of starting`, () => {
      const rng = mulberry32(42);
      const day = syntheticDay(rng, T0, { staff: 12 });
      const start = T0 + 14 * 3600_000; // 16:00 SAST
      const attack = syntheticAttack(kind, rng, start, 'S-attacker');
      const flags = watch([...day, ...attack], cfg, T0 + DAY);
      const mine = flags.filter((f: { key: string }) => f.key === 'S-attacker');
      expect(mine.length, `flags: ${JSON.stringify(flags.slice(0, 5))}`).toBeGreaterThan(0);
      const first = Math.min(...mine.map((f: { at: number }) => f.at));
      console.log(`S1 ${kind}: first flag ${Math.round((first - start) / 60_000)} min after the attack began (${[...new Set(mine.map((f: { method: string }) => f.method))].join(', ')})`);
      expect(first - start).toBeLessThanOrEqual((cfg.flagWithinMinutes as unknown as Record<string, number>)[kind] * 60_000);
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

/**
 * L386 (operator via the supervisor, 29 Nov: "YES, have the security console watch staff.area_refused"). A STAFF account
 * refused at a staff area it may not enter (an expert trying /admin, a moderator trying /expert) is a watched kind,
 * staff_refused. A burst over the ceiling in five minutes is flagged; one or two refusals are not. A member's refusals
 * are not watched (the console reads staff accounts only, Amendment 01 §4d; tests/tier1/security-console.test.ts).
 */
describe('refused staff-area attempts are watched (L386)', () => {
  const B = cfg.bucketSeconds * 1000;
  const now = T0 + DAY;
  const at = (i: number) => now - 30 * 60_000 + i * 20_000;
  it('the audit event maps to its own kind, with a ceiling', async () => {
    const { kindOf } = await import('../../src/lib/server/security/anomaly');
    expect(kindOf(cfg, 'staff.area_refused')).toBe('staff_refused');
    expect((cfg.ceilingPerBucket as Record<string, number>).staff_refused).toBeGreaterThan(0);
  });
  it('a burst of refusals by one staff account is flagged; two are not', () => {
    const ceiling = (cfg.ceilingPerBucket as Record<string, number>).staff_refused;
    const burst = Array.from({ length: ceiling + 1 }, (_, i) => ({ at: at(i), kind: 'staff_refused', key: 'S-1' }));
    expect(watch(burst, cfg, now).some((f) => f.kind === 'staff_refused' && f.key === 'S-1')).toBe(true);
    const few = [{ at: at(0), kind: 'staff_refused', key: 'S-2' }, { at: at(1) + B, kind: 'staff_refused', key: 'S-2' }];
    expect(watch(few, cfg, now).filter((f) => f.kind === 'staff_refused')).toEqual([]);
  });
  // L395 (gate TR-10): the rule's two edges, anchored to the bucket boundary the watcher uses, not to timing
  it('exactly the ceiling inside one bucket is not flagged; ceiling + 1 split across two ADJACENT buckets is', () => {
    const ceiling = (cfg.ceilingPerBucket as Record<string, number>).staff_refused;
    const edge = Math.floor((now - 20 * 60_000) / B) * B; // a bucket boundary inside the watched window
    const inOne = Array.from({ length: ceiling }, (_, i) => ({ at: edge + 1000 + i * 1000, kind: 'staff_refused', key: 'S-3' }));
    expect(watch(inOne, cfg, now).filter((f) => f.kind === 'staff_refused')).toEqual([]);
    const across = Array.from({ length: ceiling + 1 }, (_, i) => ({ at: i < 2 ? edge - 2000 + i * 1000 : edge + 1000 + i * 1000, kind: 'staff_refused', key: 'S-4' }));
    expect(new Set(across.map((e) => Math.floor(e.at / B))).size, 'two buckets').toBe(2);
    expect(watch(across, cfg, now).some((f) => f.kind === 'staff_refused' && f.key === 'S-4')).toBe(true);
  });
  it('the hourly count past an account\'s 30 is watched as the same kind (L395)', async () => {
    const { kindOf } = await import('../../src/lib/server/security/anomaly');
    expect(kindOf(cfg, 'staff.area_refused_more')).toBe('staff_refused');
  });
  it('the console explains the flag in words, and says nothing was opened', async () => {
    const { explain } = await import('../../src/lib/server/security/explain');
    const lines = explain([{ at: now, key: 'S-0123456789', kind: 'staff_refused', method: 'ceiling', value: 5, limit: 3 }], []);
    expect(lines[0].what).toBe('S-0123456789: 5 refused requests to staff pages it may not open, more than the fixed limit in five minutes.');
    expect(lines[0].touched).toBe('Nothing was opened: every try was refused before any page ran.');
    expect(lines[0].next).toMatch(/If it is a staff account, ask the person/);
    expect(lines[0].next, 'L401: a member cannot be contacted from the console').toMatch(/A member cannot be contacted from here/);
    // L395 (gate LEGAL-D): the record cannot show intent (an outside link counts too), so neither line claims it
    expect(lines[0].what + lines[0].next).not.toMatch(/kept trying|tries|misuse/);
    expect(lines[0].next).toMatch(/cannot show intent/);
    expect(JSON.stringify(lines)).not.toContain('undefined');
  });
});
