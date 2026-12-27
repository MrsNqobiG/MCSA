/**
 * F302 — which staff account is the clinical lead (operator, 27 Dec: "make this a variable for the app"). One server setting,
 * CLINICAL_LEAD_ACCOUNT: the account's own id, never a name or a handle (a handle can be taken by somebody else once its account is gone).
 * Everything that needs the lead asks here. Empty is allowed: nobody is named yet, and escalation goes to the active admins, as before.
 * It signs NOTHING: thresholds, wording and the word list stay unsigned until they are signed (clinical-signature.js). No page a man sees says who it is.
 */
import { getPool } from './db';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const setting = () => (process.env.CLINICAL_LEAD_ACCOUNT ?? '').trim();
/** The id to add to a query of accounts, or null when the setting is empty or is no account id. `LEAD_MAY` decides whether it counts. */
export const leadId = (): string | null => (UUID.test(setting()) ? setting().toLowerCase() : null);
/** Who may be the lead: a verified professional or an admin, with no deletion planned. For `operational.accounts`. */
export const LEAD_MAY = `(deletion_requested_at IS NULL AND (role = 'admin' OR (role = 'expert' AND expert_status = 'verified')))`;

/** none: not set. broken: set, but no such account, or it may not be the lead. unknown: the accounts could not be read just now. */
export type Lead = { state: 'none' | 'broken' | 'unknown' } | { state: 'ok'; handle: string; id: string };
async function look(): Promise<Lead> {
  if (!setting()) return { state: 'none' };
  const id = leadId();
  if (!id) return { state: 'broken' };
  try {
    const { rows } = await getPool('operational').query(`SELECT handle FROM operational.accounts WHERE id = $1 AND ${LEAD_MAY}`, [id]);
    return rows.length ? { state: 'ok', handle: rows[0].handle, id } : { state: 'broken' };
  } catch { return { state: 'unknown' }; }
}
export const clinicalLead = look;
/** For the professionals' pages: is a lead named, and does the setting work? Never who. */
export const leadNamed = async (): Promise<boolean> => (await look()).state === 'ok';
