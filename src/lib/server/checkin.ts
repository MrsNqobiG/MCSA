import { randomUUID } from 'node:crypto';
import { getPool } from './db';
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

/** Is this very check-in here already? Not known counts as no: a second request is the smaller harm. */
const stored = async (accountId: string, ref: string) => ((await getPool('clinical').query(`SELECT 1 FROM clinical.checkins WHERE client_ref = $1 AND account_ref = $2`, [ref, accountId]).catch(() => null))?.rowCount ?? 0) > 0;

export async function storeCheckin(accountId: string, moodId: string, queuedSeconds?: number, clientRef?: string): Promise<{ ok: true } | { ok: false; reason: 'consent_required' | 'bad_mood' | 'request_kept' }> {
  if (!MOOD_IDS.includes(moodId)) return { ok: false, reason: 'bad_mood' };
  // consent is asked live, at arrival: a check-in queued offline and withdrawn since is refused here
  if (!(await hasConsent(accountId, 'special_info_feelings'))) return { ok: false, reason: 'consent_required' };
  // G1 provenance: a check-in that waited on the phone says so, and for how long (its own clock's
  // difference, so the phone's time-of-day being wrong does not matter)
  const queued = typeof queuedSeconds === 'number';
  // L91 DG1: the check-in and the ticket it raises are ONE clinical transaction — a failure part-way leaves neither,
  // so the phone's retry (same clientRef) raises the escalation once: never zero times, never twice.
  const newId = randomUUID(), escalates = (triageCfg.checkinEscalates as string[]).includes(moodId); // the id is chosen here so the mood is sealed to this row
  const ask = { raisedBy: accountId, source: 'checkin' as const, hint: moodId, clientRef, ...(queued ? { meta: { queuedSeconds } } : {}) };
  let mood: Buffer;
  try { mood = sealMood(newId, moodId); } catch (e) {
    // L942: no field key here, so the mood can't be kept. The request it raises needs none, so it goes in now. His phone is told
    // that, and to keep the check-in: the same clientRef then stores the mood and finds this request. With no clientRef a retry would make a
    // second one; nor when this very check-in is stored already (its answer was lost), since it raised its request then.
    if (!escalates || !clientRef) throw e;
    if (!(await stored(accountId, clientRef))) await auditRaised(accountId, await insertTicket(getPool('clinical'), ask));
    return { ok: false, reason: 'request_kept' };
  }
  const client = await getPool('clinical').connect();
  let fresh = false;
  let checkinId = '';
  let raised: Raised | null = null;
  try {
    await client.query('BEGIN');
    const ins = await client.query(
      `INSERT INTO clinical.checkins (id, account_ref, mood_enc, source, derived_from, client_ref, captured_at) VALUES ($7, $1, $2, $3, $4, $5, now() - make_interval(secs => $6))
       ON CONFLICT (client_ref) WHERE client_ref IS NOT NULL DO NOTHING RETURNING id`,
      [accountId, mood, queued ? 'offline_queue' : 'app', queued ? `queued on device ${queuedSeconds}s` : null, clientRef ?? null, queued ? queuedSeconds : 0, newId] // F62: captured_at is when he tapped
    );
    checkinId = ins.rows[0]?.id ?? '';
    fresh = ins.rows.length > 0; // a repeat (same clientRef) was already stored, with its ticket, by the first copy
    // NODE A10 → A7: a mood the (unsigned) config lists reaches the human queue. No content,
    // never Tier 1 from a tap alone; covered by the same explicit special-information consent.
    // A LATE one (queued offline) is routed exactly the same and carries its delay to the human, so
    // nobody mistakes an hours-old check-in for a live one. Whether a late one should still reach
    // the queue at all is a clinician question (ledger L61) — the build does not decide it.
    if (fresh && escalates) {
      raised = await insertTicket(client, ask);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  if (fresh) void countOnMap(accountId, checkinId); // A13: he is saved by now; never waited for, never thrown
  if (fresh) await auditEvent(accountId, 'checkin.recorded', {}); // the event, never the value
  if (raised) await auditRaised(accountId, raised);
  return { ok: true };
}
