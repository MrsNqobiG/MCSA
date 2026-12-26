import cfg from '../../../config/crews-community.v0.json';
import flow from '../../../config/avatar-flow.v0.json';
import { mergePicks } from '$lib/picks-merge';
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

/** `was`: what the page showed before he changed it (F260). With it, what he changed on another phone in the meantime is kept too; if both
 *  phones picked a different province nothing is saved, and `now` is what stands. Without it (a page from before F260) his picks go in as sent. */
export async function saveDetails(accountId: string, d: Details, was?: Details): Promise<{ ok: boolean; now: Details }> {
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN');
    await c.query('INSERT INTO operational.profiles (account_id) VALUES ($1) ON CONFLICT (account_id) DO NOTHING', [accountId]);
    const r = (await c.query('SELECT shown_province AS province, languages FROM operational.profiles WHERE account_id = $1 FOR UPDATE', [accountId])).rows[0] as Details;
    const { clash, province, languages } = was ? mergePicks(was, d, r) : { clash: false, ...d };
    const now = clash ? { province: r.province, languages: r.languages } : { province, languages: LANGUAGES.filter((l) => languages.includes(l)) };
    if (!clash) await c.query('UPDATE operational.profiles SET shown_province = $2, languages = $3, updated_at = now() WHERE account_id = $1', [accountId, now.province, now.languages]);
    await c.query('COMMIT');
    return { ok: !clash, now };
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

export async function saveScene(accountId: string, scene: string): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.profiles (account_id, scene) VALUES ($1, $2)
     ON CONFLICT (account_id) DO UPDATE SET scene = EXCLUDED.scene, updated_at = now()`, [accountId, scene]);
}
