import { createHmac } from 'node:crypto';
import { env } from '../env';

/**
 * A short, stable reference for an account on the security screens (the decryption monitor, the watcher, the
 * timeline). Keyed with the server's session secret, so the audit log alone (which holds raw account ids) cannot be
 * used to recompute it. Not the Data Self-Defence D4 keyed-identifier scheme (a separate key outside the database):
 * that is not built, and this reuses the session secret until it is.
 */
export function staffRef(accountId: string): string {
  return 'S-' + createHmac('sha256', env().SESSION_SECRET).update('mcsa-staff-ref|' + accountId.toLowerCase()).digest('hex').slice(0, 10);
}

/**
 * L949, eighteenth review: the request that a Yes in the moment belongs to, as his consent record keeps it. The ticket holds the request's own reference. Were it
 * here too, a request that went without his name (his sign-in had ended by then) could be tied to his account by anybody who reads both stores
 * (operator, 23 Dec: nothing links it to his account). The same for every retry, so one answer is still one row. After a change of the session secret an
 * answer that is sent again is written down a second time.
 */
export function onceRef(accountId: string, ref: string): string {
  return 'once-' + createHmac('sha256', env().SESSION_SECRET).update(`mcsa-once-consent|${accountId.toLowerCase()}|${ref.toLowerCase()}`).digest('hex').slice(0, 32);
}
