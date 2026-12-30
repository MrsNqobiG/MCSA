import cfg from '../../../config/staff-idle.v0.json';
import { getPool } from './db';

/**
 * X-12 (L1156): a staff sign-in ends when nobody uses it. The limits are the operator's. A professional who is on call has none: signing
 * in again must never stand between him and a man who asked for help. A member has none either. Help needs no sign-in at all.
 */
export const LIMITS = cfg.limitSeconds, WARN_SECONDS = cfg.warnSeconds;
const TOUCH_AFTER = 30; // seconds: one write at most every half minute

/** For the one query that reads a sign-in (auth.ts): needs `s` (sessions) and `a` (accounts). Null: no limit for him now. */
export const LIMIT_SQL = `CASE WHEN a.role = 'moderator' THEN ${LIMITS.moderator} WHEN a.role = 'admin' THEN ${LIMITS.admin}
  WHEN a.role = 'expert' AND a.expert_status = 'verified' AND NOT EXISTS (SELECT 1 FROM operational.on_call o WHERE o.account_id = a.id AND o.active) THEN ${LIMITS.expert} END`;

export interface Idle { limit: number | null; quiet: number; staff: boolean }
export const isIdle = (i: Idle): boolean => i.limit !== null && i.quiet >= i.limit;
/** seconds left, or null when he has no limit now */
export const secondsLeft = (i: Idle): number | null => (i.limit === null ? null : Math.max(0, Math.ceil(i.limit - i.quiet)));

/** What an open page does by itself is not somebody using it. */
const BY_ITSELF = (method: string, path: string) => path === '/expert/stream' || (method === 'GET' && path === '/api/staff/still-here');
export async function seen(sessionId: string, i: Idle, method: string, path: string): Promise<void> {
  if (!i.staff || i.quiet < TOUCH_AFTER || BY_ITSELF(method, path)) return;
  await getPool('operational').query('UPDATE operational.sessions SET seen_at = now() WHERE id = $1', [sessionId]);
}

/** Going on call lifts the limit, so a sign-in he left somewhere, already ended by it, is taken away first. */
export async function dropIdle(accountId: string): Promise<void> {
  await getPool('operational').query(
    `DELETE FROM operational.sessions s USING operational.accounts a WHERE a.id = s.account_id AND a.id = $1 AND s.seen_at <= now() - make_interval(secs => (${LIMIT_SQL}))`, [accountId]);
}

/** the pages with a man's words or staff work on them: an idle one is left for "You're signed out", and carries the warning script */
export const STAFF_PAGE = /^\/(verify|admin|expert|moderate|review|staff-watch|staff-record)(\/|$)/;
export const withWarning = (html: string, i: Idle): string =>
  html.replace('</body>', `<script src="/staff-idle.js" data-left="${i.limit}" data-warn="${WARN_SECONDS}" defer></script></body>`);
