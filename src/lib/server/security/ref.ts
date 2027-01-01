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
