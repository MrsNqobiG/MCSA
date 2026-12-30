import { createHash } from 'node:crypto';
import cfg from '../../../config/staff-choices.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';

/**
 * MD-02, X-36 (F223) — what a staff member may say yes to. OPERATIONAL store, migration 0143. Off until he turns it on. Nothing in the app may ask
 * this file before it lets him do his work, and nobody is ever shown who said no: tests/unit/staff-choices.test.ts holds both.
 */
/** who is asked: a professional and an admin are never asked about Flexes (X-41) */
export type Who = 'expert' | 'moderator' | 'admin' | 'grootman';
export const CHOICES = (cfg.choices as { id: string; title: string; words: string; for?: Who[] }[]).map((c) => ({ ...c, wording: createHash('sha256').update(JSON.stringify([c.title, c.words])).digest('hex') }));
export interface Choice { id: string; title: string; words: string; wording: string; yes: boolean; at: string | null }

export const choicesFor = (who: Who) => CHOICES.filter((c) => !c.for || c.for.includes(who));

const NEWEST = 'SELECT DISTINCT ON (account_id, what) account_id, what, yes, wording, said_at FROM operational.staff_choices';
/** A yes to older words does not count as a yes to new ones. */
export async function myChoices(me: string, who: Who): Promise<Choice[]> {
  const rows = (await getPool('operational').query(`${NEWEST} WHERE account_id = $1 ORDER BY account_id, what, id DESC`, [me])).rows;
  return choicesFor(who).map((c) => { const r = rows.find((x) => x.what === c.id && x.wording === c.wording); return { id: c.id, title: c.title, words: c.words, wording: c.wording, yes: r?.yes ?? false, at: r?.said_at.toISOString() ?? null }; });
}
/** false: the words changed while his page was open, so nothing is written down */
export async function choose(me: string, answers: { id: string; wording: string; yes: boolean }[], who: Who): Promise<boolean> {
  if (!answers.length || answers.some((a) => choicesFor(who).find((c) => c.id === a.id)?.wording !== a.wording)) return false;
  const now = await myChoices(me, who);
  for (const a of answers) {
    const was = now.find((c) => c.id === a.id)!;
    if (was.at && was.yes === a.yes) continue; // said the same again
    await getPool('operational').query('INSERT INTO operational.staff_choices (account_id, what, yes, wording) VALUES ($1, $2, $3, $4)', [me, a.id, a.yes, a.wording]);
    await auditEvent(me, 'staff.choice', {}); // that he answered, never what: the log is read by admins
  }
  return true;
}
/** For admins: only the people who say yes today, and only while they work here, or walk with a man as his grootman (F404). */
export async function saidYes(what: string): Promise<{ handle: string; role: string }[]> {
  const c = CHOICES.find((x) => x.id === what);
  if (!c) return [];
  return (await getPool('operational').query(`SELECT a.handle, CASE WHEN a.role = 'member' THEN 'grootman' ELSE a.role END AS role FROM (${NEWEST} WHERE what = $1 ORDER BY account_id, what, id DESC) n JOIN operational.accounts a ON a.id = n.account_id
    WHERE n.yes AND n.wording = $2 AND (a.role IN ('expert', 'moderator', 'admin') OR EXISTS (SELECT 1 FROM operational.mentorship m WHERE m.grootman_id = a.id AND m.status = 'active')) AND a.deletion_requested_at IS NULL ORDER BY lower(a.handle) LIMIT 200`, [what, c.wording])).rows;
}
/** X-41: who has joined his team's board, and since when. Only src/lib/server/flexes.ts asks, and it gives out totals, never a name. */
export async function joined(team: 'moderator' | 'grootman'): Promise<{ id: string; since: Date }[]> {
  const c = CHOICES.find((x) => x.id === 'flexes')!;
  return (await getPool('operational').query(`SELECT a.id, n.said_at AS since FROM (${NEWEST} WHERE what = 'flexes' ORDER BY account_id, what, id DESC) n JOIN operational.accounts a ON a.id = n.account_id
    WHERE n.yes AND n.wording = $1 AND a.deletion_requested_at IS NULL AND CASE WHEN $2 = 'moderator' THEN a.role = 'moderator' ELSE a.role = 'member' AND EXISTS (SELECT 1 FROM operational.mentorship m WHERE m.grootman_id = a.id AND m.status = 'active') END`, [c.wording, team])).rows;
}
/** s23: every answer he gave */
export async function choicesExport(me: string) {
  return (await getPool('operational').query('SELECT what, yes, wording, said_at AS at FROM operational.staff_choices WHERE account_id = $1 ORDER BY id', [me])).rows;
}
