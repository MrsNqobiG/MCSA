import cfg from '../../../config/crews-community.v0.json';
import { getPool } from './db';

/** F23 (N14, A15) — the province and languages a man chose to show on his profile. OPERATIONAL store. Fixed lists, never free text. */
export const PROVINCES = cfg.crews.provinces, LANGUAGES = cfg.crews.languages;
export interface Details { province: string | null; languages: string[] }
const shape = (r?: { province: string | null; languages: string[] }): Details => ({ province: r?.province ?? null, languages: r?.languages ?? [] });

/** His own. Whether another man may open his profile at all is decided first, by profileRooms. */
export async function detailsOf(accountId: string): Promise<Details> {
  return shape((await getPool('operational').query(`SELECT province, languages FROM operational.profiles WHERE account_id = $1`, [accountId])).rows[0]);
}

export async function saveDetails(accountId: string, d: Details): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.profiles (account_id, province, languages) VALUES ($1, $2, $3)
     ON CONFLICT (account_id) DO UPDATE SET province = EXCLUDED.province, languages = EXCLUDED.languages, updated_at = now()`,
    [accountId, d.province, LANGUAGES.filter((l) => d.languages.includes(l))]);
}
