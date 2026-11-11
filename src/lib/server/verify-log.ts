import { getPool, storeConfigured } from './db';
import { auditEvent } from './audit';
import { recordStaffRead } from './staff-read';

/**
 * L365 (security review F3): logging one render of the verification queue. The queue shows every waiting expert's
 * handle, profession, years, languages and documents list, so EVERY render is a read of each of them: record.read for
 * each expert shown, always ("Who has seen my record" folds a repeat within ten minutes, so a reveal right after an
 * opening adds no new line for him). verify.queue_viewed is the verifier's justified opening: written on every plain
 * opening; after a successful reveal it is skipped only when this verifier already opened the queue in the last ten
 * minutes WITH THE SAME REASON (L365 review) (otherwise a reveal posted straight away would be an opening nobody logged).
 */
const RECENT_SECONDS = 600;

export async function recordQueueView(me: { accountId: string; role: string }, why: string, shown: readonly string[], opts: { afterReveal: boolean }): Promise<void> {
  let log = true;
  if (opts.afterReveal && storeConfigured('audit')) {
    try {
      const recent = (await getPool('audit').query(
        `SELECT 1 FROM audit.log WHERE actor = $1 AND event_type = 'verify.queue_viewed' AND meta->>'reason' = $3
            AND at > now() - make_interval(secs => $2) LIMIT 1`,
        [me.accountId, RECENT_SECONDS, why])).rowCount;
      log = !recent;
    } catch {
      log = true; // cannot tell: log it; a spare entry is better than a missing one
    }
  }
  if (log) await auditEvent(me.accountId, 'verify.queue_viewed', { reason: why });
  await recordStaffRead(me, shown, 'expert_file'); // L350: each waiting expert sees this read (N33)
}
