import { getPool } from './db';
import { decryptField, encryptField } from './crypto';
import { ON } from './shifts';

/**
 * One typed reason per queue per shift (operator, 25 Oct 2026; L985). Moderators' queues only: the review queue asks once for each man (operator, Q44),
 * and one man opened by his name is asked for every time. The page still writes every opening down, with this reason.
 */
export type Queue = 'reports' | 'held' | 'burst' | 'edits' | 'unchecked' | 'decisions';

/** The reason he typed now, or the one he gave for this queue this shift; '' means the page has to ask. Off shift nothing is kept. `?ask`: he wants to write another. */
export async function reasonFor(me: string, queue: Queue, url: URL): Promise<string> {
  const typed = (url.searchParams.get('why') ?? '').trim().slice(0, 200), op = getPool('operational');
  if (!typed && url.searchParams.has('ask')) return '';
  try {
    const sealed = (await op.query(`SELECT s.reasons_enc->>$2 AS r FROM operational.staff_shifts s WHERE s.account_id = $1 AND ${ON}`, [me, queue])).rows[0] as { r: string | null } | undefined;
    if (!sealed) return typed;
    const had = sealed.r ? decryptField(Buffer.from(sealed.r, 'base64')) : '';
    if (!typed || typed === had) return had;
    await op.query(`UPDATE operational.staff_shifts s SET reasons_enc = s.reasons_enc || jsonb_build_object($2::text, $3::text) WHERE s.account_id = $1 AND ${ON}`, [me, queue, encryptField(typed).toString('base64')]);
  } catch { /* it can't be read or kept: what he typed still counts, and without it the page asks */ }
  return typed;
}
