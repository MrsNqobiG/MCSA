import cfg from '../../../config/aims.v0.json';
import { getPool } from './db';

/** F172 (N98) — what a man is working towards. OPERATIONAL store. A fixed list, never free text; nobody sees it until he says who may. */
export const AIM_GROUPS = cfg.groups;
export const AIMS_MOST = cfg.most;
export const AIMS_FOR = ['everyone', 'crews', 'nobody'] as const;
export type AimsFor = (typeof AIMS_FOR)[number];
const ALL = new Map(cfg.groups.flatMap((g) => g.aims).map((a) => [a.id, a]));
/** a pick taken off the list later is simply not shown */
const known = (ids: string[]) => [...ALL.values()].filter((a) => ids.includes(a.id));

export interface Aims { picks: string[]; who: AimsFor }
export async function aimsOf(me: string): Promise<Aims> {
  const r = (await getPool('operational').query('SELECT aims, aims_for FROM operational.profiles WHERE account_id = $1', [me])).rows[0];
  return { picks: known(r?.aims ?? []).map((a) => a.id), who: r?.aims_for ?? 'nobody' };
}
/** F453 (N120): the list as he reads it, his own picks first, for a lesson's goal with [aim] in it. Read for himself only; nothing is stored. */
export async function aimsFirst(me: string | null): Promise<{ label: string; mine: boolean }[]> {
  const picks = me ? (await aimsOf(me)).picks : [];
  return [...ALL.values()].map((a) => ({ label: a.label, mine: picks.includes(a.id) })).sort((a, b) => Number(b.mine) - Number(a.mine));
}
export async function saveAims(me: string, a: Aims): Promise<{ ok: true } | { ok: false; reason: 'too_many' }> {
  const picks = known(a.picks).map((x) => x.id);
  if (picks.length > AIMS_MOST) return { ok: false, reason: 'too_many' };
  await getPool('operational').query(
    `INSERT INTO operational.profiles (account_id, aims, aims_for) VALUES ($1, $2, $3)
     ON CONFLICT (account_id) DO UPDATE SET aims = EXCLUDED.aims, aims_for = EXCLUDED.aims_for, updated_at = now()`, [me, picks, a.who]);
  return { ok: true };
}
/** The labels another man may read on his profile. 'crews': only a man in an open crew with him. */
export async function aimsSeenBy(viewer: string, owner: string): Promise<string[]> {
  const { picks, who } = await aimsOf(owner);
  if (!picks.length || who === 'nobody') return [];
  if (who === 'crews' && !(await getPool('operational').query(
    `SELECT 1 FROM operational.crew_members x JOIN operational.crew_members y ON y.crew_id = x.crew_id JOIN operational.crews c ON c.id = x.crew_id AND c.status = 'open' WHERE x.account_id = $1 AND y.account_id = $2 LIMIT 1`, [viewer, owner])).rowCount) return [];
  return known(picks).map((a) => a.label);
}
/** What his picks lead to: a Plan to start and a crew theme, each once. */
export const leadsTo = (picks: string[]) => known(picks).map((a) => ({ label: a.label, plan: a.plan, theme: a.theme }));
