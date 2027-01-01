import { getPool, giveBack } from './db';
import { sealMood } from './mood-cipher';
import { hasConsent } from './identity';
import { auditEvent } from './audit';
import { countOnMap } from './majita-map';
import { insertTicket, auditRaised, type Raised } from './triage';
import triageCfg from '../../../config/triage.v0.json';
import { Component } from '../mockup/logic.js';

/**
 * Daily check-in (Data-Lifecycle type 4, NODE A10): one declared value, field-encrypted
 * in the clinical store, no trajectories. GATED on the explicit special-information
 * consent, asked live on every call — that is how a withdrawal propagates.
 * The mood scale itself is the mock-up's and is ⟦CLINICIAN-UNSIGNED⟧.
 */
const MOOD_IDS: string[] = new Component({}).renderVals().moods.map((m: { id: string }) => m.id);

export async function storeCheckin(accountId: string, moodId: string, waited?: number | 'unknown', clientRef?: string): Promise<{ ok: true } | { ok: false; reason: 'consent_required' | 'bad_mood' }> {
  if (!MOOD_IDS.includes(moodId)) return { ok: false, reason: 'bad_mood' };
  // consent is asked live, at arrival: a check-in queued offline and withdrawn since is refused here
  if (!(await hasConsent(accountId, 'special_info_feelings'))) return { ok: false, reason: 'consent_required' };
  // G1 provenance: a check-in that waited on the phone says so, and for how long (its own clock's
  // difference, so the phone's time-of-day being wrong does not matter)
  // 'unknown': it waited, and his clock was changed meanwhile. It is dated when it came, and says that its age is not known.
  const queued = waited !== undefined;
  const queuedSeconds = typeof waited === 'number' ? waited : 0;
  // L91 DG1: the check-in and the ticket it raises are ONE clinical transaction — a failure part-way leaves neither,
  // so the phone's retry (same clientRef) raises the escalation once: never zero times, never twice.
  const client = await getPool('clinical').connect();
  let fresh = false;
  let checkinId = '';
  let raised: Raised | null = null;
  try {
    await client.query('BEGIN');
    const ins = await client.query(
      `INSERT INTO clinical.checkins (account_ref, mood_enc, source, derived_from, client_ref, captured_at) VALUES ($1, $2, $3, $4, $5, now() - make_interval(secs => $6))
       ON CONFLICT (client_ref) WHERE client_ref IS NOT NULL DO NOTHING RETURNING id`,
      [accountId, sealMood(moodId), queued ? 'offline_queue' : 'app', !queued ? null : waited === 'unknown' ? 'queued on device, wait not known' : `queued on device ${waited}s`, clientRef ?? null, queuedSeconds] // F62: captured_at is when he tapped
    );
    checkinId = ins.rows[0]?.id ?? '';
    fresh = ins.rows.length > 0; // a repeat (same clientRef) was already stored, with its ticket, by the first copy
    // NODE A10 → A7: a mood the (unsigned) config lists reaches the human queue. No content,
    // never Tier 1 from a tap alone; covered by the same explicit special-information consent.
    // A LATE one (queued offline) is routed exactly the same and carries its delay to the human, so
    // nobody mistakes an hours-old check-in for a live one. Whether a late one should still reach
    // the queue at all is a clinician question (ledger L61) — the build does not decide it.
    if (fresh && (triageCfg.checkinEscalates as string[]).includes(moodId)) {
      raised = await insertTicket(client, { raisedBy: accountId, source: 'checkin', hint: moodId, ...(queued ? { meta: waited === 'unknown' ? { ageUnknown: true } : { queuedSeconds } } : {}) });
    }
    await client.query('COMMIT');
    client.release();
  } catch (e) {
    await giveBack(client, e);
    throw e;
  }
  if (fresh && waited !== 'unknown') void countOnMap(accountId, checkinId); // nobody knows which day that one is. A13: he is saved by now; never waited for, never thrown
  if (fresh) await auditEvent(accountId, 'checkin.recorded', {}); // the event, never the value
  if (raised) await auditRaised(accountId, raised);
  if (!(triageCfg.checkinEscalates as string[]).includes(moodId)) return { ok: true };
  return { ok: true, ...(raised || (!fresh && clientRef && await stillInList(accountId, clientRef)) ? { inList: true } : {}) };
}
/** Sent again, and stored before: is the request that the first copy raised still open? Both rows were written in one transaction, so they carry the same time. A
 *  look that fails is not an error of his check-in: he is only not told that it is in the list. */
async function stillInList(accountId: string, clientRef: string): Promise<boolean> {
  try {
    return Boolean((await getPool('clinical').query(
      `SELECT 1 FROM clinical.checkins c JOIN clinical.crisis_tickets t ON t.raised_by = c.account_ref AND t.source = 'checkin' AND t.created_at = c.at
        WHERE c.client_ref = $1 AND c.account_ref = $2 AND t.status <> 'closed' LIMIT 1`, [clientRef, accountId])).rowCount);
  } catch { return false; }
}
