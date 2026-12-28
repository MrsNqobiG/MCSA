import { getPool } from './db';
import { total } from './studies';

/**
 * F371 (RS-05): how many men said yes to each kind of research, and how many stopped. Totals only: under ten hidden, the rest to the nearest five.
 * A: the app's own switch, "help research". B: questions over some time. C: interviews and group talks. Each yes is its own; none opens another.
 * A man who left a study keeps only a "no" there, so who stopped B or C is counted from the AUDIT log, which never says which study.
 */
type Me = { accountId: string; role: string };
export interface Tiers { a: number | null; aStopped: number | null; b: number | null; c: number | null; bcStopped: number | null; ever: boolean }
export async function consentTiers(me: Me): Promise<Tiers> {
  const op = getPool('operational'); if (me.role !== 'admin' || !(await op.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount) throw new Error('forbidden');
  const [r, left] = await Promise.all([op.query(`WITH man AS (SELECT id FROM operational.accounts WHERE role = 'member' AND deletion_requested_at IS NULL), last AS (SELECT DISTINCT ON (c.account_id) c.account_id, c.granted FROM operational.consent_records c JOIN man ON man.id = c.account_id WHERE c.purpose = 'research' ORDER BY c.account_id, c.id DESC),
      inn AS (SELECT DISTINCT p.account_id, s.tier FROM operational.study_people p JOIN operational.studies s ON s.id = p.study_id JOIN man ON man.id = p.account_id WHERE p.said = 'yes')
    SELECT (SELECT count(*)::int FROM last WHERE granted) AS a, (SELECT count(*)::int FROM last l WHERE NOT l.granted AND EXISTS (SELECT 1 FROM operational.consent_records c WHERE c.account_id = l.account_id AND c.purpose = 'research' AND c.granted)) AS a_stopped,
      (SELECT count(*)::int FROM inn WHERE tier = 'B') AS b, (SELECT count(*)::int FROM inn WHERE tier = 'C') AS c`), getPool('audit').query(`SELECT count(DISTINCT actor)::int AS n FROM audit.log WHERE event_type = 'study.left'`)]), x = r.rows[0], n = left.rows[0].n;
  return { a: total(x.a), aStopped: total(x.a_stopped), b: total(x.b), c: total(x.c), bcStopped: total(n), ever: x.a + x.a_stopped + x.b + x.c + n >= 10 };
}
