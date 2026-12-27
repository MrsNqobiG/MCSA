import cfg from '../../../config/notification-kinds.v0.json';
import { getPool } from './db';

/** N32 (L1116) — the kinds of notification he switched off. OPERATIONAL store. What has no switch always arrives. */
export const KINDS = cfg.kinds.map((k) => k.id);
export const kindOf = (why: string | null): string | null => cfg.kinds.find((k) => why !== null && k.why.includes(why))?.id ?? null;
/** SQL: he has not switched this kind off. `kind`: a parameter holding kindOf(why), null for what has no switch. */
export const WANTS = (to: string, kind: string) => `NOT EXISTS (SELECT 1 FROM operational.profiles w WHERE w.account_id = ${to} AND ${kind} = ANY(w.notices_off))`;

export async function kindsOff(accountId: string): Promise<string[]> {
  const off = (await getPool('operational').query('SELECT notices_off FROM operational.profiles WHERE account_id = $1', [accountId])).rows[0]?.notices_off as string[] | undefined;
  return KINDS.filter((k) => off?.includes(k));
}

/** One kind at a time, so two open pages never undo each other. */
export async function setKind(accountId: string, kind: string, on: boolean): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.profiles AS p (account_id, notices_off) VALUES ($1, CASE WHEN $3 THEN '{}'::text[] ELSE ARRAY[$2::text] END)
     ON CONFLICT (account_id) DO UPDATE SET notices_off = CASE WHEN $3 THEN array_remove(p.notices_off, $2::text) ELSE array_append(array_remove(p.notices_off, $2::text), $2::text) END, updated_at = now()`, [accountId, kind, on]);
}
