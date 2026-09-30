import { getPool } from './db';
import { encryptField } from './crypto';
import { hasConsent } from './identity';
import { auditEvent } from './audit';
import { raiseTicket } from './triage';
import triageCfg from '../../../config/triage.v0.json';
// @ts-expect-error generated JS module without types
import { Component } from '../mockup/logic.js';

/**
 * Daily check-in (Data-Lifecycle type 4, NODE A10): one declared value, field-encrypted
 * in the clinical store, no trajectories. GATED on the explicit special-information
 * consent, asked live on every call — that is how a withdrawal propagates.
 * The mood scale itself is the mock-up's and is ⟦CLINICIAN-UNSIGNED⟧.
 */
const MOOD_IDS: string[] = new Component({}).renderVals().moods.map((m: { id: string }) => m.id);

export async function storeCheckin(accountId: string, moodId: string, queuedSeconds?: number): Promise<{ ok: true } | { ok: false; reason: 'consent_required' | 'bad_mood' }> {
  if (!MOOD_IDS.includes(moodId)) return { ok: false, reason: 'bad_mood' };
  // consent is asked live, at arrival: a check-in queued offline and withdrawn since is refused here
  if (!(await hasConsent(accountId, 'special_info_feelings'))) return { ok: false, reason: 'consent_required' };
  // G1 provenance: a check-in that waited on the phone says so, and for how long (its own clock's
  // difference, so the phone's time-of-day being wrong does not matter)
  const queued = typeof queuedSeconds === 'number';
  await getPool('clinical').query(
    'INSERT INTO clinical.checkins (account_ref, mood_enc, source, derived_from) VALUES ($1, $2, $3, $4)',
    [accountId, encryptField(moodId), queued ? 'offline_queue' : 'app', queued ? `queued on device ${queuedSeconds}s` : null]
  );
  await auditEvent(accountId, 'checkin.recorded', {}); // the event, never the value
  // NODE A10 → A7: a mood the (unsigned) config lists reaches the human queue. No content,
  // never Tier 1 from a tap alone; covered by the same explicit special-information consent.
  // A LATE one (queued offline) is routed exactly the same and carries its delay to the human, so
  // nobody mistakes an hours-old check-in for a live one. Whether a late one should still reach
  // the queue at all is a clinician question (ledger L61) — the build does not decide it.
  if ((triageCfg.checkinEscalates as string[]).includes(moodId)) {
    await raiseTicket({ raisedBy: accountId, source: 'checkin', hint: moodId, ...(queued ? { meta: { queuedSeconds } } : {}) });
  }
  return { ok: true };
}
