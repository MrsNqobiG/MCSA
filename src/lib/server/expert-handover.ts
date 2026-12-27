import { getPool } from './db';
import { auditEvent } from './audit';
import { callOffBooking, decideBooking } from './bookings';
import { bookable } from './expert-pause';
import { log } from './log';

/**
 * PR-46 (F182), sessions only — a professional who can't be there lets several men know at once, and may name a colleague. OPERATIONAL store.
 * No man is moved to somebody he did not choose: he reads the name and books, or not. The colleague learns nothing about him.
 * Tickets, care conversations and questions are not here: a man gave those to one person, and the first two have their own ways back.
 */
export async function colleagues(me: string): Promise<string[]> {
  return (await getPool('operational').query(`SELECT a.handle FROM operational.accounts a WHERE a.id <> $1 AND ${bookable('a.id')} ORDER BY lower(a.handle) LIMIT 200`, [me])).rows.map((r) => r.handle);
}
export interface HandOver { told: number; missed: number }
/** Each `at` is the time on his screen: a session the man has moved since is left alone and counted in `missed`. Null: that colleague can't be booked now. */
export async function handOver(me: string, picked: { id: string; at: string | null }[], colleague: string | null): Promise<HandOver | null> {
  const op = getPool('operational');
  const to = colleague ? (await op.query(`SELECT a.id FROM operational.accounts a WHERE lower(a.handle) = lower($1) AND a.id <> $2 AND ${bookable('a.id')}`, [colleague, me])).rows[0]?.id as string | undefined : undefined;
  if (colleague && !to) return null;
  let told = 0, lost = 0;
  for (const b of picked) {
    try {
      const status = (await op.query('SELECT status FROM operational.bookings WHERE id = $1 AND expert_account_id = $2', [b.id, me])).rows[0]?.status;
      const r = status === 'confirmed' && b.at ? await callOffBooking(me, b.id, b.at, to) : status === 'requested' ? await decideBooking(me, b.id, 'declined', b.at, to) : { ok: false };
      if (r.ok) told++;
    } catch { lost++; } // L961: that one is as it was; the others go on
  }
  if (told && to) await auditEvent(me, 'booking.colleague_named', { sessions: told });
  if (lost) { log.error('session_not_called_off', { count: lost }); throw new Error('some sessions were not called off'); } // his page says which are left, and to try those again
  return { told, missed: picked.length - told };
}
