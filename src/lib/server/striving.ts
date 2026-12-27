import cfg from '../../../config/striving.v0.json';
import { getPool } from './db';

/** N98 (L1108) — what he is working towards. OPERATIONAL store, fixed list. The picks about health or faith can't be sent here. */
const PICKS = cfg.groups.flatMap((g) => g.picks as { id: string; label: string; phoneOnly?: boolean }[]).filter((p) => !p.phoneOnly);
export const STRIVINGS = PICKS.map((p) => p.id), SEEN = cfg.seen.map((s) => s.id), MOST = cfg.most;
export interface Striving { picks: string[]; seen: string }
const said = (ids: string[]) => PICKS.filter((p) => ids.includes(p.id)).map((p) => p.label[0].toLowerCase() + p.label.slice(1)).join(', ');

export async function strivingOf(accountId: string): Promise<Striving> {
  const r = (await getPool('operational').query('SELECT striving, striving_seen FROM operational.profiles WHERE account_id = $1', [accountId])).rows[0];
  return { picks: STRIVINGS.filter((id) => r?.striving.includes(id)), seen: r?.striving_seen ?? 'nobody' };
}

export async function saveStriving(accountId: string, s: Striving): Promise<void> {
  await getPool('operational').query(
    `INSERT INTO operational.profiles (account_id, striving, striving_seen) VALUES ($1, $2, $3)
     ON CONFLICT (account_id) DO UPDATE SET striving = EXCLUDED.striving, striving_seen = EXCLUDED.striving_seen, updated_at = now()`,
    [accountId, STRIVINGS.filter((id) => s.picks.includes(id)), s.seen]);
}

/** One line for another man's phone, or nothing. "Both" is only what the two of them chose; nothing else about either is read. */
export async function towards(viewerId: string, accountId: string): Promise<string> {
  const his = await strivingOf(accountId);
  if (!his.picks.length || his.seen === 'nobody') return '';
  if (his.seen === 'crews' && viewerId !== accountId && !(await getPool('operational').query(
    `SELECT 1 FROM operational.crew_members a JOIN operational.crew_members b ON b.crew_id = a.crew_id JOIN operational.crews c ON c.id = a.crew_id AND c.status = 'open'
      WHERE a.account_id = $1 AND b.account_id = $2 LIMIT 1`, [viewerId, accountId])).rowCount) return '';
  const mine = viewerId === accountId ? [] : (await strivingOf(viewerId)).picks, both = his.picks.filter((id) => mine.includes(id));
  const rest = his.picks.filter((id) => !both.includes(id));
  return [both.length && `You're both working towards: ${said(both)}`, rest.length && `${both.length ? 'Also' : 'Working towards'}: ${said(rest)}`].filter(Boolean).join('. ');
}
