import cfg from '../../../config/crews-community.v0.json';
import flow from '../../../config/avatar-flow.v0.json';
import { getPool } from './db';

/** F23 (N14, A15) — the province and languages a man chose to show on his profile. OPERATIONAL store. Fixed lists, never free text. */
export const PROVINCES = cfg.crews.provinces, LANGUAGES = cfg.crews.languages;
/** ON-13: the ten backdrops (F26) */
export const SCENES = flow.on13.scenes.map((s) => s.id);
export interface Details { province: string | null; languages: string[] }
export interface Shown extends Details { scene: string | null }
const shape = (r?: Shown): Shown => ({ province: r?.province ?? null, languages: r?.languages ?? [], scene: r?.scene ?? null });

/** His own. Whether another man may open his profile at all is decided first, by profileRooms. */
export async function detailsOf(accountId: string): Promise<Shown> {
  return shape((await getPool('operational').query(`SELECT shown_province AS province, languages, scene FROM operational.profiles WHERE account_id = $1`, [accountId])).rows[0]);
}

export async function saveDetails(accountId: string, d: Details): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.profiles (account_id, shown_province, languages) VALUES ($1, $2, $3)
     ON CONFLICT (account_id) DO UPDATE SET shown_province = EXCLUDED.shown_province, languages = EXCLUDED.languages, updated_at = now()`,
    [accountId, d.province, LANGUAGES.filter((l) => d.languages.includes(l))]);
}

export async function saveScene(accountId: string, scene: string): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.profiles (account_id, scene) VALUES ($1, $2)
     ON CONFLICT (account_id) DO UPDATE SET scene = EXCLUDED.scene, updated_at = now()`, [accountId, scene]);
}
