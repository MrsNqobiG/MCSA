// semgrep --test fixture for mcsa-crisis-no-limiter (never imported by the app)
// ruleid: mcsa-crisis-no-limiter
import { limited } from '$lib/server/ratelimit';
// ruleid: mcsa-crisis-no-limiter
import { overLimit as o } from '../../lib/server/ratelimit';
// ruleid: mcsa-crisis-no-limiter
import * as rl from '$lib/server/ratelimit';
// ok: mcsa-crisis-no-limiter
import { raiseTicket } from '$lib/server/triage';

export async function POST(ip: string) {
  // ruleid: mcsa-crisis-no-limiter
  if (await limited(`crisis:${ip}`, 5, 60_000)) return { ok: false };
  // ruleid: mcsa-crisis-no-limiter
  if (await overLimit(`crisis:${ip}`, 5)) return { ok: false };
  // ruleid: mcsa-crisis-no-limiter
  if (await rl.limited(`crisis:${ip}`, 5, 60_000)) return { ok: false };
  // ruleid: mcsa-crisis-no-limiter
  if (await guardedAttempt(`crisis:${ip}`)) return { ok: false };
  // ruleid: mcsa-crisis-no-limiter
  const lazy = await import('$lib/server/ratelimit');
  // ok: mcsa-crisis-no-limiter
  return raiseTicket(ip, lazy, o);
}
