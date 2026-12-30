import { getPool } from './db';
import { auditEvent } from './audit';
import { leadsOut } from './experts';
import { FEWEST } from './studies';
import { askSecond, tellFirst } from './releases';

/**
 * F272 (ST-14): what a study found and what changed because of it, once a quarter, for the men who are in it.
 * One admin writes it, a different one shows it after saying no number in it is about fewer than ten men. It can't be shown while fewer than ten men
 * are in the study. A man sees only the studies he is in now; leaving takes them off his page. Nobody is told who reads it.
 */
export const MOST_WORDS = 600;
type Me = { accountId: string; role: string };
export type NoFinding = 'forbidden' | 'gone' | 'missing' | 'too_long' | 'leads_out' | 'quarter' | 'small' | 'twice' | 'yours' | 'few' | 'not_sure';
type Said = { ok: true } | { ok: false; reason: NoFinding };
const no = (reason: NoFinding) => ({ ok: false as const, reason }), op = () => getPool('operational');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isAdmin = async (me: Me) => me.role === 'admin' && !!(await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;
/** a count of men under ten, in figures or in words. It catches the plain ones; the second admin answers for the rest. */
const SMALL = /\b(?:[0-9]|one|two|three|four|five|six|seven|eight|nine)\s+(?:of\s+(?:the|our)\s+)?(?:men|man|people|person|participants?|brothers?|guys?)\b/i;

/** this quarter and the three before it, South African time, newest first */
export function quarters(now = new Date()): string[] {
  const sa = new Date(now.getTime() + 2 * 3_600_000); let y = sa.getUTCFullYear(), q = Math.floor(sa.getUTCMonth() / 3) + 1;
  return Array.from({ length: 4 }, () => { const s = `${y}-Q${q}`; if (--q === 0) { q = 4; y--; } return s; });
}

export interface Finding { id: string; quarter: string; found: string; did: string; shown: boolean; mine: boolean }
export async function findingsOf(me: Me, study: string): Promise<Finding[]> {
  if (!(await isAdmin(me))) throw new Error('forbidden'); if (!UUID.test(study)) return [];
  return (await op().query('SELECT id, quarter, found, did, shown_at, made_by FROM operational.study_findings WHERE study_id = $1 ORDER BY quarter DESC LIMIT 100', [study])).rows
    .map((r) => ({ id: r.id, quarter: r.quarter, found: r.found, did: r.did, shown: !!r.shown_at, mine: r.made_by === me.accountId }));
}
export async function writeFinding(me: Me, study: string, w: { quarter: string; found: string; did: string }): Promise<Said> {
  const text = (s: string) => s.replace(/\r\n/g, '\n').trim(), found = text(w.found), did = text(w.did);
  if (!(await isAdmin(me))) return no('forbidden'); if (!UUID.test(study)) return no('gone'); if (!found || !did) return no('missing'); if (found.length > MOST_WORDS || did.length > MOST_WORDS) return no('too_long');
  if (!quarters().includes(w.quarter)) return no('quarter'); if ([found, did].some(leadsOut)) return no('leads_out'); if ([found, did].some((x) => SMALL.test(x))) return no('small');
  const r = await op().query(`INSERT INTO operational.study_findings (study_id, quarter, found, did, made_by) SELECT id, $2, $3, $4, $5 FROM operational.studies WHERE id = $1 AND status <> 'draft' ON CONFLICT DO NOTHING`, [study, w.quarter, found, did, me.accountId]);
  if (!r.rowCount) return no((await op().query(`SELECT 1 FROM operational.study_findings WHERE study_id = $1 AND quarter = $2`, [study, w.quarter])).rowCount ? 'twice' : 'gone');
  await auditEvent(me.accountId, 'study.finding_written', { study }); await askSecond(me.accountId); return { ok: true };
}
export async function showFinding(me: Me, study: string, id: string, sure: boolean): Promise<Said> {
  if (!(await isAdmin(me))) return no('forbidden'); if (!sure) return no('not_sure'); if (!UUID.test(study) || !UUID.test(id)) return no('gone');
  const f = (await op().query(`SELECT made_by, shown_at, (SELECT count(DISTINCT account_id)::int FROM operational.study_people p WHERE p.study_id = f.study_id AND p.said = 'yes') AS men FROM operational.study_findings f WHERE id = $1 AND study_id = $2`, [id, study])).rows[0];
  if (!f || f.shown_at) return no('gone'); if (f.made_by === me.accountId) return no('yours'); if (f.men < FEWEST) return no('few');
  if (!(await op().query(`UPDATE operational.study_findings SET shown_at = now(), shown_by = $3 WHERE id = $1 AND study_id = $2 AND shown_at IS NULL AND made_by IS DISTINCT FROM $3`, [id, study, me.accountId])).rowCount) return no('gone');
  await auditEvent(me.accountId, 'study.finding_shown', { study }); tellFirst(f.made_by, me.accountId); return { ok: true };
}
/** one admin is enough to take it away, shown or not */
export async function dropFinding(me: Me, study: string, id: string): Promise<boolean> {
  if (!(await isAdmin(me)) || !UUID.test(study) || !UUID.test(id)) return false; const gone = (await op().query('DELETE FROM operational.study_findings WHERE id = $1 AND study_id = $2 RETURNING made_by', [id, study])).rows[0];
  if (gone) { await auditEvent(me.accountId, 'study.finding_dropped', { study }); tellFirst(gone.made_by, me.accountId); } return !!gone;
}

export interface Helped { id: string; title: string; closed: boolean; findings: { quarter: string; found: string; did: string }[] }
/** ST-14: the studies he is in now, each with what was shown about it */
export async function helpedBy(accountId: string): Promise<Helped[]> {
  const s = (await op().query(`SELECT id, title, status FROM operational.studies s WHERE status <> 'draft' AND EXISTS (SELECT 1 FROM operational.study_people p WHERE p.study_id = s.id AND p.account_id = $1 AND p.said = 'yes') ORDER BY opened_at DESC`, [accountId])).rows;
  const f = (await op().query('SELECT study_id, quarter, found, did FROM operational.study_findings WHERE study_id = ANY($1) AND shown_at IS NOT NULL ORDER BY quarter DESC', [s.map((x) => x.id)])).rows;
  return s.map((x) => ({ id: x.id, title: x.title, closed: x.status === 'closed', findings: f.filter((y) => y.study_id === x.id).map(({ quarter, found, did }) => ({ quarter, found, did })) }));
}
