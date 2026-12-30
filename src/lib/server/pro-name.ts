import { getPool } from './db';
import { auditEvent } from './audit';
import { notify, lines } from './notifications';
import { leadsOut, revealRegistration } from './experts';

/**
 * F346 (N49; operator, 24 Oct) — men see a professional's real name, his council and his registration number.
 * It starts with him: he types it and says yes. A person checks it against his papers; nothing shows before that.
 * Changing it starts the check again; taking it back takes it off men's screens at once. Never in a log or a notice.
 */
export const COUNCILS = ['HPCSA', 'SACSSP'] as const;
export type Council = (typeof COUNCILS)[number];
export interface MyName { name: string; council: Council | null; state: 'none' | 'waiting' | 'back' | 'shown'; toHim: string | null; hasNumber: boolean; man: boolean }
const PRO = `a.role = 'expert' AND a.expert_status = 'verified'`;
export const NAME_WAITS = `${PRO} AND a.deletion_requested_at IS NULL AND p.name_asked_at IS NOT NULL AND p.name_checked_at IS NULL AND p.name_to_him IS NULL`;
const FROM = `operational.expert_profiles p JOIN operational.accounts a ON a.id = p.account_id`, op = () => getPool('operational');

export async function myName(me: string): Promise<MyName | null> {
  const r = (await op().query(`SELECT p.real_name, p.council, p.name_asked_at, p.name_checked_at, p.name_to_him, p.says_man, p.registration_number_enc IS NOT NULL AS has FROM ${FROM} WHERE a.id = $1`, [me])).rows[0];
  return r ? { name: r.real_name ?? '', council: r.council, state: r.name_checked_at ? 'shown' : r.name_to_him ? 'back' : r.name_asked_at ? 'waiting' : 'none', toHim: r.name_to_him, hasNumber: r.has, man: r.says_man } : null;
}
/** The same name and council again changes nothing: a checked name is never taken down by a second press. */
export async function askName(me: string, typed: string, council: string): Promise<{ ok: true } | { ok: false; reason: 'name' | 'council' | 'no_number' | 'not_verified' }> {
  const name = typed.replace(/\s+/g, ' ').trim();
  if (name.length < 3 || name.length > 80 || !/^[\p{L}\p{M}][\p{L}\p{M}.'’ -]*$/u.test(name) || leadsOut(name)) return { ok: false, reason: 'name' };
  if (!(COUNCILS as readonly string[]).includes(council)) return { ok: false, reason: 'council' };
  const now = await myName(me);
  if (now && !now.hasNumber) return { ok: false, reason: 'no_number' };
  const r = await op().query(`UPDATE operational.expert_profiles p SET real_name = $2, council = $3, name_asked_at = now(), name_checked_at = NULL, name_checked_by = NULL, name_to_him = NULL, registration_shown = NULL
      FROM operational.accounts a WHERE p.account_id = $1 AND a.id = p.account_id AND ${PRO} AND (p.real_name IS DISTINCT FROM $2 OR p.council IS DISTINCT FROM $3 OR p.name_to_him IS NOT NULL)`, [me, name, council]);
  if (!r.rowCount) return now?.name === name && now.council === council && (now.state === 'waiting' || now.state === 'shown') ? { ok: true } : { ok: false, reason: 'not_verified' };
  await auditEvent(me, 'expert.name_asked', {}); // never the name
  return { ok: true };
}
export async function takeNameBack(me: string): Promise<boolean> {
  const r = await op().query(`UPDATE operational.expert_profiles SET real_name = NULL, council = NULL, name_asked_at = NULL, name_checked_at = NULL, name_checked_by = NULL, name_to_him = NULL, registration_shown = NULL WHERE account_id = $1 AND real_name IS NOT NULL`, [me]);
  if (r.rowCount) await auditEvent(me, 'expert.name_off', {});
  return r.rowCount === 1;
}
export async function sayMan(me: string, on: boolean): Promise<boolean> {
  const r = await op().query(`UPDATE operational.expert_profiles p SET says_man = $2 FROM operational.accounts a WHERE p.account_id = $1 AND a.id = p.account_id AND ${PRO}`, [me, on]);
  if (r.rowCount) await auditEvent(me, 'expert.man_set', {}); // that he answered, never what
  return r.rowCount === 1;
}

export const namesWaiting = async (): Promise<number> => (await op().query(`SELECT count(*)::int AS n FROM ${FROM} WHERE ${NAME_WAITS}`)).rows[0].n;
export async function namesToCheck(most = 50) {
  const { rows } = await op().query(`SELECT a.id, a.handle, p.real_name, p.council, p.profession, p.name_asked_at::text AS seen,
      COALESCE((SELECT json_agg(json_build_object('id', c.id, 'kind', c.kind) ORDER BY c.kind) FROM operational.expert_credentials c WHERE c.account_id = a.id), '[]') AS docs
    FROM ${FROM} WHERE ${NAME_WAITS} ORDER BY p.name_asked_at, a.id LIMIT $1`, [most]);
  return rows.map((r) => ({ id: r.id as string, handle: r.handle as string, name: r.real_name as string, council: r.council as Council, profession: r.profession as string, seen: r.seen as string, docs: r.docs as { id: string; kind: string }[] }));
}
/** A PERSON's answer about exactly what she read (`seen`). A yes opens his number once, through the decryption guard, and copies it to his page. */
export async function decideName(staff: { accountId: string; role: string }, id: string, seen: string, yes: boolean, toHim = ''): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'words' | 'gone' | 'number' }> {
  if (!['moderator', 'admin'].includes(staff.role)) return { ok: false, reason: 'forbidden' };
  const words = toHim.trim();
  if (!yes && (!words || words.length > 300)) return { ok: false, reason: 'words' };
  if (!(await op().query(`SELECT 1 FROM ${FROM} WHERE a.id = $1 AND ${NAME_WAITS} AND p.name_asked_at::text = $2`, [id, seen])).rowCount) return { ok: false, reason: 'gone' };
  let number: string | null = null;
  if (yes) { const n = await revealRegistration(staff, id, 'to show it beside his name, with his yes', 'name'); if (!n.ok) return { ok: false, reason: 'number' }; number = n.registration; }
  const r = await op().query(`UPDATE operational.expert_profiles p SET name_checked_at = CASE WHEN $3 THEN now() END, name_checked_by = $4, registration_shown = $5, name_to_him = $6
      FROM operational.accounts a WHERE p.account_id = $1 AND a.id = p.account_id AND ${NAME_WAITS} AND p.name_asked_at::text = $2`, [id, seen, yes, staff.accountId, number, yes ? null : words]);
  if (!r.rowCount) return { ok: false, reason: 'gone' };
  await auditEvent(staff.accountId, yes ? 'expert.name_checked' : 'expert.name_back', { accountId: id });
  void notify(id, 'System', yes ? lines.nameShown() : lines.nameBack(), null, 'expert_file');
  return { ok: true };
}
