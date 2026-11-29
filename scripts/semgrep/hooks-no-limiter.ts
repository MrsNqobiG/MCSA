// semgrep --test fixture for mcsa-hooks-no-limiter-call (never imported by the app)
// ok: mcsa-hooks-no-limiter-call
import { purgeRateBuckets } from './lib/server/ratelimit';
import * as rl from './lib/server/ratelimit';
declare function limited(k: string, n: number, ms: number): Promise<boolean>;
declare function overLimit(k: string, n: number): Promise<boolean>;
declare function guardedAttempt(k: string): Promise<boolean>;
declare function count(k: string): Promise<number>;

export async function handle(ip: string) {
  // ok: mcsa-hooks-no-limiter-call
  await purgeRateBuckets();
  // ruleid: mcsa-hooks-no-limiter-call
  if (await limited(`any:${ip}`, 5, 60_000)) return 429;
  // ruleid: mcsa-hooks-no-limiter-call
  if (await overLimit(`any:${ip}`, 5)) return 429;
  // ruleid: mcsa-hooks-no-limiter-call
  if (await guardedAttempt(`any:${ip}`)) return 429;
  // ruleid: mcsa-hooks-no-limiter-call
  if ((await count(`any:${ip}`)) > 5) return 429;
  // ruleid: mcsa-hooks-no-limiter-call
  if (await rl.limited(`any:${ip}`, 5, 60_000)) return 429;
  // ruleid: mcsa-hooks-no-limiter-call
  if (await rl.overLimit(`any:${ip}`, 5)) return 429;
  // ruleid: mcsa-hooks-no-limiter-call
  if (await rl.guardedAttempt(`any:${ip}`)) return 429;
  // ruleid: mcsa-hooks-no-limiter-call
  if ((await rl.count(`any:${ip}`)) > 5) return 429;
  return 200;
}

// a bare call that is not the import (shadowing parameters): only the bare patterns see these
export async function shadowed(limited: (k: string) => boolean, overLimit: (k: string) => boolean, guardedAttempt: (k: string) => boolean, count: (k: string) => number) {
  // ruleid: mcsa-hooks-no-limiter-call
  limited('a');
  // ruleid: mcsa-hooks-no-limiter-call
  overLimit('a');
  // ruleid: mcsa-hooks-no-limiter-call
  guardedAttempt('a');
  // ruleid: mcsa-hooks-no-limiter-call
  return count('a');
}
