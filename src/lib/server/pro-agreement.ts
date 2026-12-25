import { createHash } from 'node:crypto';
import cfg from '../../../config/pro-agreement.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';

/** N42 (F233) — how professionals work here, signed by himself. The words are not approved yet: `approved` stays false until a lawyer and a clinician have signed them. OPERATIONAL store, his own only. */
export const AGREEMENT = { version: cfg.version, approved: cfg.approved, cards: cfg.cards };
export const AGREED_WORDS = createHash('sha256').update(JSON.stringify([cfg.approved, cfg.cards])).digest('hex');
const CHANGED = cfg.changed as Record<string, string>;

export interface Signed { version: number; at: string; current: boolean; changed: string[] }
/** the last one he signed */
export async function signedAgreement(me: string): Promise<Signed | null> {
  const r = (await getPool('operational').query('SELECT version, wording, signed_at FROM operational.pro_agreements WHERE account_id = $1 ORDER BY (wording = $2) DESC, signed_at DESC LIMIT 1', [me, AGREED_WORDS])).rows[0];
  return r ? { version: r.version, at: r.signed_at.toISOString(), current: r.wording === AGREED_WORDS, changed: Array.from({ length: Math.max(0, cfg.version - r.version) }, (_, i) => CHANGED[String(r.version + 1 + i)]).filter(Boolean) } : null;
}
export const agreementDue = async (me: string): Promise<boolean> => !(await signedAgreement(me))?.current;
/** false: the words changed while his page was open, so nothing is signed */
export async function signAgreement(me: string, wording: string): Promise<boolean> {
  if (wording !== AGREED_WORDS) return false;
  const r = await getPool('operational').query('INSERT INTO operational.pro_agreements (account_id, version, wording) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [me, cfg.version, AGREED_WORDS]);
  if (r.rowCount) await auditEvent(me, 'pro.agreement_signed', { version: cfg.version, wording: AGREED_WORDS });
  return true;
}
/** his data copy: every one he signed */
export const agreementsSigned = async (me: string) => (await getPool('operational').query('SELECT version, wording, signed_at AS "signedAt" FROM operational.pro_agreements WHERE account_id = $1 ORDER BY signed_at', [me])).rows;
