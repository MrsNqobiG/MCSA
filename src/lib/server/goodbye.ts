import { createHash, randomBytes } from 'node:crypto';
import { getPool } from './db';
import { auditEvent } from './audit';

/** F34 (N104): what he gave, for him alone, and one question he may answer without his name. OPERATIONAL store only. */
/** ten minutes, for the goodbye page only, unreadable by scripts; the page takes it out when it opens */
export const BYE_COOKIE = 'mcsa_bye';
const hash = (ticket: string) => createHash('sha256').update(ticket).digest('hex');

/** days he showed up, posts, answers to brothers, Respect given, shoutouts given. Counts only: no room, no words, never compared. */
export async function whatHeGave(accountId: string): Promise<number[]> {
  const r = (await getPool('operational').query(
    `SELECT (SELECT count(*) FROM operational.show_up_days WHERE account_id = $1)::int AS days,
            (SELECT count(*) FROM operational.posts WHERE account_id = $1 AND parent_id IS NULL AND deleted_at IS NULL AND NOT is_demo)::int AS posts,
            (SELECT count(*) FROM operational.posts c JOIN operational.posts p ON p.id = c.parent_id
              WHERE c.account_id = $1 AND p.account_id <> $1 AND c.deleted_at IS NULL AND NOT c.is_demo)::int AS answers,
            (SELECT count(*) FROM operational.reactions WHERE account_id = $1 AND kind = 'respect')::int AS respect,
            (SELECT count(*) FROM operational.shoutouts WHERE from_id = $1 AND NOT removed AND deleted_at IS NULL)::int AS shoutouts`, [accountId])).rows[0];
  return [r.days, r.posts, r.answers, r.respect, r.shoutouts];
}

/** one-time leave to answer, handed to the phone that asked for the deletion */
export async function goodbyeTicket(): Promise<string> {
  const op = getPool('operational'), ticket = randomBytes(24).toString('base64url');
  await op.query(`INSERT INTO operational.goodbye_answers (ticket_hash) VALUES ($1)`, [hash(ticket)]);
  return ticket;
}

/** run hourly with the deletions: tickets nobody used go once their month and the next are over */
export async function sweepGoodbyes(): Promise<void> {
  await getPool('operational').query(`DELETE FROM operational.goodbye_answers WHERE ticket_hash IS NOT NULL AND captured_at < date_trunc('month', now()) - interval '1 month'`);
}

/** false: used already, or not one of ours */
export async function answerGoodbye(ticket: string, words: string): Promise<boolean> {
  const r = await getPool('operational').query(
    `UPDATE operational.goodbye_answers SET body = $2, ticket_hash = NULL WHERE ticket_hash = $1`, [hash(ticket), words]);
  return r.rowCount === 1;
}

export const GOODBYES_PAGE = 50;
export const goodbyesWaiting = async (): Promise<number> => (await getPool('operational').query('SELECT count(*)::int AS n FROM operational.goodbye_answers WHERE body IS NOT NULL')).rows[0].n;
export async function goodbyes(most = GOODBYES_PAGE): Promise<{ id: string; words: string; month: string }[]> {
  return (await getPool('operational').query(
    `SELECT id, body AS words, to_char(captured_at AT TIME ZONE 'Africa/Johannesburg', 'FMMonth YYYY') AS month
       FROM operational.goodbye_answers WHERE body IS NOT NULL ORDER BY captured_at DESC, id LIMIT $1`, [most])).rows;
}

export async function removeGoodbye(adminId: string, id: string): Promise<boolean> {
  const r = await getPool('operational').query(`DELETE FROM operational.goodbye_answers WHERE id = $1 AND body IS NOT NULL`, [id]);
  if (r.rowCount) await auditEvent(adminId, 'goodbye.removed', { answerId: id });
  return r.rowCount === 1;
}
