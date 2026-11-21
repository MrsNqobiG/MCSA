import { getPool } from './db';
import { sealMood } from './mood-cipher';
import { hasConsent } from './identity';
import { auditEvent } from './audit';
import { insertTicket, auditRaised, type Raised } from './triage';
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

export async function storeCheckin(accountId: string, moodId: string, queuedSeconds?: number, clientRef?: string, origin?: 'composer'): Promise<{ ok: true } | { ok: false; reason: 'consent_required' | 'bad_mood' }> {
  if (!MOOD_IDS.includes(moodId)) return { ok: false, reason: 'bad_mood' };
  // consent is asked live, at arrival: a check-in queued offline and withdrawn since is refused here
  if (!(await hasConsent(accountId, 'special_info_feelings'))) return { ok: false, reason: 'consent_required' };
  // G1 provenance: a check-in that waited on the phone says so, and for how long (its own clock's
  // difference, so the phone's time-of-day being wrong does not matter)
  const queued = typeof queuedSeconds === 'number';
  // L91 DG1: the check-in and the ticket it raises are ONE clinical transaction — a failure part-way leaves neither,
  // so the phone's retry (same clientRef) raises the escalation once: never zero times, never twice.
  const client = await getPool('clinical').connect();
  let fresh = false;
  let raised: Raised | null = null;
  try {
    await client.query('BEGIN');
    const ins = await client.query(
      `INSERT INTO clinical.checkins (account_ref, mood_enc, source, derived_from, client_ref) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (client_ref) WHERE client_ref IS NOT NULL DO NOTHING RETURNING id`,
      // L632 (A5): derived_from says where the feeling was picked, for the record and a future reader; NO staff screen reads it yet (L633)
      [accountId, sealMood(moodId), queued ? 'offline_queue' : 'app', [origin === 'composer' ? 'composer feeling' : null, queued ? `queued on device ${queuedSeconds}s` : null].filter(Boolean).join('; ') || null, clientRef ?? null]
    );
    fresh = ins.rows.length > 0; // a repeat (same clientRef) was already stored, with its ticket, by the first copy
    // NODE A10 → A7: a mood the (unsigned) config lists reaches the human queue. No content,
    // never Tier 1 from a tap alone; covered by the same explicit special-information consent.
    // A LATE one (queued offline) is routed exactly the same and carries its delay to the human, so
    // nobody mistakes an hours-old check-in for a live one. Whether a late one should still reach
    // the queue at all is a clinician question (ledger L61) — the build does not decide it.
    if (fresh && (triageCfg.checkinEscalates as string[]).includes(moodId)) {
      // L632: origin is recorded in the ticket meta, same tier as a heavy tap. NO staff screen shows it yet (L633: open item)
      const meta = { ...(queued ? { queuedSeconds } : {}), ...(origin === 'composer' ? { origin } : {}) };
      raised = await insertTicket(client, { raisedBy: accountId, source: 'checkin', hint: moodId, ...(Object.keys(meta).length ? { meta } : {}) });
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  if (fresh) await auditEvent(accountId, 'checkin.recorded', {}); // the event, never the value
  if (raised) await auditRaised(accountId, raised);
  return { ok: true };
}
