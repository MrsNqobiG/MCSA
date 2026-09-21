import { getPool } from './db';
import { encryptField } from './crypto';
import { hasConsent } from './identity';
import { auditEvent } from './audit';
// @ts-expect-error generated JS module without types
import { Component } from '../mockup/logic.js';

/**
 * Daily check-in (Data-Lifecycle type 4, NODE A10): one declared value, field-encrypted
 * in the clinical store, no trajectories. GATED on the explicit special-information
 * consent, asked live on every call — that is how a withdrawal propagates.
 * The mood scale itself is the mock-up's and is ⟦CLINICIAN-UNSIGNED⟧.
 */
const MOOD_IDS: string[] = new Component({}).renderVals().moods.map((m: { id: string }) => m.id);

export async function storeCheckin(accountId: string, moodId: string): Promise<{ ok: true } | { ok: false; reason: 'consent_required' | 'bad_mood' }> {
  if (!MOOD_IDS.includes(moodId)) return { ok: false, reason: 'bad_mood' };
  if (!(await hasConsent(accountId, 'special_info_feelings'))) return { ok: false, reason: 'consent_required' };
  await getPool('clinical').query('INSERT INTO clinical.checkins (account_ref, mood_enc) VALUES ($1, $2)', [
    accountId, encryptField(moodId)
  ]);
  await auditEvent(accountId, 'checkin.recorded', {}); // the event, never the value
  return { ok: true };
}
