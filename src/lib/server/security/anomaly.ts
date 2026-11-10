/**
 * S1 — the anomaly watcher (Amendment 01 §4b; approved by the operator 10 Nov). No dependency.
 *
 * Input: SYSTEM METADATA only — { at (ms), kind, key } where kind is one of login, login_failed, decrypt, export,
 * tripwire, and key is a staff reference (never an account id, never content). Output: FLAGS for a person to read.
 * A flag never acts: only the fixed rules of S5 act (lockdown), and a person decides what a flag means.
 *
 * Three fixed, explainable tests per series (one series = one key × one kind, in fixed buckets):
 *  - ceiling: more than ceilingPerBucket[kind] in one bucket or in the last two together (tripwire: a single hit is enough);
 *  - EWMA: a bucket far above that series' own moving average (sigma × moving sd), and at least `floor`;
 *  - CUSUM: the last hour's total keeps running above the series' own normal — catches a slow ramp that never
 *    trips the ceiling or a single bucket's EWMA.
 * One flag per series, method and episode (an episode ends at the first quiet bucket), so one attack is one line.
 * Only CLOSED buckets are judged: an event in the current five minutes is seen when that bucket closes (at most five
 * minutes late; a tripwire hit is therefore flagged within ten minutes, as config says).
 * The numbers are proposals tuned on synthetic traffic only (config/security-watch.v0.json).
 */
import type { Ev, Flag, Rng, WatchCfg } from './types';

type Bucketed = 'ceiling' | 'ewma' | 'cusum';
const METHODS: Bucketed[] = ['ceiling', 'ewma', 'cusum'];

/** @param now ms; the watcher looks back 24 hours from here */
export function watch(events: Ev[], cfg: WatchCfg, now: number): Flag[] {
  const B = cfg.bucketSeconds * 1000;
  const end = Math.floor(now / B) * B;
  const start = end - 24 * 3600_000;
  const n = Math.round((end - start) / B);
  const series = new Map<string, number[]>();
  for (const e of events) {
    if (e.at < start || e.at >= end || !(e.kind in cfg.ceilingPerBucket)) continue;
    const id = e.key + '\u0000' + e.kind;
    let s = series.get(id);
    if (!s) { s = new Array<number>(n).fill(0); series.set(id, s); }
    s[Math.floor((e.at - start) / B)]++;
  }
  const flags: Flag[] = [];
  const perHour = Math.round(3600_000 / B);
  for (const [id, s] of series) {
    const [key, kind] = id.split('\u0000');
    const ceiling = cfg.ceilingPerBucket[kind];
    const { lambda, sigma, minSamples, floor } = cfg.ewma;
    const cz = cfg.cusum;
    let mean = 0, varr = 0, samples = 0;           // EWMA of the bucket count
    let hMean = 0, hVar = 0;                        // slow EWMA of the last hour's total (CUSUM baseline)
    let S = 0;
    let rolling = 0;
    const inEpisode: Record<Bucketed, boolean> = { ceiling: false, ewma: false, cusum: false };
    for (let i = 0; i < n; i++) {
      const x = s[i];
      rolling += x - (i >= perHour ? s[i - perHour] : 0);
      const at = start + i * B;
      const hit: Record<Bucketed, boolean> = { ceiling: false, ewma: false, cusum: false };
      // ceiling: one bucket, or the last two together — a burst split across a bucket edge is still one burst
      // (found by the bucket-edge test: eight exports in five minutes, four in each bucket, slipped under it)
      const pair = x + (i > 0 ? s[i - 1] : 0);
      if (x > ceiling || pair > ceiling) hit.ceiling = true;
      // EWMA on the bucket count (test against the baseline BEFORE this bucket)
      if (samples >= minSamples) {
        const sd = Math.sqrt(varr);
        if (x >= floor && x > mean + sigma * sd) hit.ewma = true;
      }
      // CUSUM on the last hour's total, standardised against its own slow baseline
      if (samples >= cz.minSamples) {
        const m = Math.max(hMean, cz.floorMean);
        const sd = Math.max(Math.sqrt(hVar), cz.floorSd);
        S = Math.max(0, S + (rolling - m) / sd - cz.k);
        if (S > cz.h) { hit.cusum = true; S = 0; }
      }
      for (const method of METHODS) {
        if (hit[method] && !inEpisode[method]) {
          const value = method === 'cusum' ? rolling : method === 'ceiling' ? Math.max(x, pair) : x;
          const limit = method === 'ceiling' ? ceiling : method === 'ewma' ? Math.max(floor, Math.round(mean + sigma * Math.sqrt(varr))) : Math.round(Math.max(hMean, cz.floorMean) + cz.k * Math.max(Math.sqrt(hVar), cz.floorSd));
          flags.push({ at, key, kind, method, value, limit });
        }
        inEpisode[method] = hit[method] || (inEpisode[method] && x > 0);
      }
      // baselines learn only from buckets that raised nothing, so an attack never teaches the watcher it is normal;
      // the hour baseline also stops learning while the CUSUM sum is building (a slow ramp must not become "normal")
      if (!hit.ceiling && !hit.ewma && !hit.cusum) {
        const d = x - mean;
        mean += lambda * d;
        varr = (1 - lambda) * (varr + lambda * d * d);
      }
      if (!hit.ceiling && !hit.ewma && !hit.cusum && S === 0) {
        const hd = rolling - hMean;
        hMean += 0.05 * hd;
        hVar = 0.95 * (hVar + 0.05 * hd * hd);
      }
      samples++;
    }
  }
  return flags.sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));
}

/** Map audit event types to watcher kinds (config.kinds); anything else is ignored. */
export function kindOf(cfg: Pick<WatchCfg, 'kinds'>, eventType: string): string | null {
  for (const [kind, types] of Object.entries(cfg.kinds)) if (types.includes(eventType)) return kind;
  return null;
}

/** Seeded PRNG (mulberry32), so synthetic days are the same on every run. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const poisson = (rng: Rng, lambda: number): number => { let k = 0, p = 1; const L = Math.exp(-lambda); do { k++; p *= rng(); } while (p > L); return k - 1; };

/**
 * A normal synthetic day (SYNTHETIC: invented traffic for testing the watcher, not a model of real staff).
 * Staff sign in two to four times in their shift, mistype now and then, and the professionals read help requests one
 * at a time, a few an hour at most. Most work days (06:00–18:00 UTC = 08:00–20:00 SAST); every sixth works nights
 * (18:00–06:00 UTC), as on-call professionals do (review fix: without night shifts, every night hour looked unusual).
 */
export function syntheticDay(rng: Rng, dayStart: number, { staff = 12 }: { staff?: number } = {}): Ev[] {
  const out: Ev[] = [];
  for (let s = 0; s < staff; s++) {
    const key = 'S-staff' + String(s).padStart(2, '0');
    const night = s % 6 === 5;
    const h0 = night ? 18 : 6;
    const work = () => dayStart + ((h0 + rng() * 12) % 24) * 3600_000;
    const logins = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < logins; i++) out.push({ at: work(), kind: 'login', key });
    if (rng() < 0.3) out.push({ at: work(), kind: 'login_failed', key });
    if (s % 2 === 0 || night) for (let h = 0; h < 12; h++) for (let i = poisson(rng, 0.4); i > 0; i--) out.push({ at: dayStart + (((h0 + h) % 24) + rng()) * 3600_000, kind: 'decrypt', key });
    if (rng() < 0.1) out.push({ at: work(), kind: 'export', key });
  }
  return out;
}

export type SyntheticAttack = 'bulk_decrypt' | 'credential_stuffing' | 'export_burst' | 'tripwire' | 'slow_decrypt_ramp' | 'night_mix';

/** SYNTHETIC attacks, each starting at `start`, under the key given. */
export function syntheticAttack(kind: SyntheticAttack, rng: Rng, start: number, key: string): Ev[] {
  const out: Ev[] = [];
  const spread = (n: number, ms: number, k: string) => { for (let i = 0; i < n; i++) out.push({ at: start + rng() * ms, kind: k, key }); };
  if (kind === 'bulk_decrypt') spread(40, 10 * 60_000, 'decrypt');
  else if (kind === 'credential_stuffing') spread(30, 5 * 60_000, 'login_failed');
  else if (kind === 'export_burst') spread(8, 5 * 60_000, 'export');
  else if (kind === 'tripwire') spread(1, 60_000, 'tripwire');
  else if (kind === 'slow_decrypt_ramp') {
    // two hours, rising from one to five reads per five minutes: never over the per-bucket ceiling, never one big bucket
    for (let b = 0; b < 24; b++) { const c = 1 + Math.floor(b / 6); for (let i = 0; i < c; i++) out.push({ at: start + b * 300_000 + rng() * 300_000, kind: 'decrypt', key }); }
  } else if (kind === 'night_mix') {
    // 03:00 SAST: a few sign-ins, a few reads and two exports in one hour. Low volume, odd hour, odd mix.
    spread(3, 3600_000, 'login'); spread(4, 3600_000, 'decrypt'); spread(2, 3600_000, 'export');
  } else throw new Error('unknown synthetic attack ' + String(kind));
  return out;
}
