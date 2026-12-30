import notices from '../../../config/notifications.v0.json';
import { getPool } from './db';
import { encryptField, decryptField } from './crypto';
import { auditEvent } from './audit';
import { hashOf, labelOf, post, pushPublicKey, readSubscription, type Sub } from './staff-push';

/**
 * F392 (MS-26, X-13, X-14, HP-27, N32) — one neutral line on a man's own phone, because he asked for it (operator: opt-in, at a time he
 * picks, quiet hours 22:00 to 07:00 to begin with, nothing private on the lock screen).
 *   - The line is always the same one. What waits, who it is from and how many there are never leave the server.
 *   - Once a day at most, at his time, and only when something is unread; and once for a session reminder he switched on himself.
 *   - Marked as sent before it is sent: a fault costs him one line, never two. The page says it can come late or not at all.
 *   - Its own switch (MEMBER_REMINDERS): off, no key is given out, so no phone can be added and nothing goes.
 */
const DAY = 1440, MOST_PHONES = 5, WINDOW = 60;
const on = () => process.env.MEMBER_REMINDERS === 'on' || (process.env.ALERT_SENDER === 'fake' && process.env.MEMBER_REMINDERS !== 'off'); // the fake sender delivers nothing
export const reminderKey = (): string | null => (on() ? pushPublicKey() : null);

const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const minuteOf = (t: string): number | null => { const m = /^([01]\d|2[0-3]):(00|30)$/.exec(t); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
/** Is this minute of the day inside his quiet hours? The same time twice means he has none. */
export const isQuiet = (m: number, from: number, to: number): boolean => (m - from + DAY) % DAY < (to - from + DAY) % DAY;
const saNow = (now: Date) => { const l = new Date(now.getTime() + 2 * 3_600_000); return { day: l.toISOString().slice(0, 10), minute: l.getUTCHours() * 60 + l.getUTCMinutes() }; };

export interface MyReminders { key: string | null; at: string; from: string; to: string; phones: { h: string; label: string; added: string; gone: boolean }[] }
export async function myReminders(accountId: string): Promise<MyReminders> {
  const op = getPool('operational');
  const [p, phones] = await Promise.all([
    op.query('SELECT at_minute, quiet_from, quiet_to FROM operational.my_reminders WHERE account_id = $1', [accountId]),
    op.query(`SELECT encode(endpoint_hash, 'hex') AS h, label, created_at, gone_at IS NOT NULL AS gone FROM operational.my_reminder_phones WHERE account_id = $1 ORDER BY created_at`, [accountId])]);
  const t = p.rows[0] ?? { at_minute: 1080, quiet_from: 1320, quiet_to: 420 };
  return { key: reminderKey(), at: clock(t.at_minute), from: clock(t.quiet_from), to: clock(t.quiet_to), phones: phones.rows.map((r) => ({ h: r.h, label: r.label, added: r.created_at.toISOString(), gone: r.gone })) };
}

export type Times = { at: string; from: string; to: string };
const read = (t: Times) => { const at = minuteOf(t.at), from = minuteOf(t.from), to = minuteOf(t.to); return at === null || from === null || to === null ? 'bad_time' as const : isQuiet(at, from, to) ? 'quiet' as const : { at, from, to }; };

/** Turn it on for this phone. The phone belongs to whoever turned it on last: a shared phone must not go on telling the man before. */
export async function addPhone(accountId: string, subscription: unknown, times: Times, userAgent: string): Promise<{ ok: true } | { ok: false; reason: 'off' | 'bad_phone' | 'bad_time' | 'quiet' | 'too_many' }> {
  if (!reminderKey()) return { ok: false, reason: 'off' };
  const sub = readSubscription(subscription), t = read(times);
  if (!sub) return { ok: false, reason: 'bad_phone' };
  if (typeof t === 'string') return { ok: false, reason: t };
  const op = getPool('operational');
  const r = await op.query(
    `INSERT INTO operational.my_reminder_phones (endpoint_hash, account_id, sub_enc, label)
     SELECT $1, $2, $3, $4 WHERE (SELECT count(*) FROM operational.my_reminder_phones WHERE account_id = $2 AND endpoint_hash <> $1) < $5
     ON CONFLICT (endpoint_hash) DO UPDATE SET account_id = EXCLUDED.account_id, sub_enc = EXCLUDED.sub_enc, label = EXCLUDED.label, created_at = now(), gone_at = NULL`,
    [hashOf(sub.endpoint), accountId, encryptField(JSON.stringify(sub)), labelOf(userAgent), MOST_PHONES]);
  if (!r.rowCount) return { ok: false, reason: 'too_many' };
  await saveTimes(accountId, times);
  await auditEvent(accountId, 'reminders.phone_added', {});
  return { ok: true };
}
export async function saveTimes(accountId: string, times: Times): Promise<{ ok: true } | { ok: false; reason: 'bad_time' | 'quiet' }> {
  const t = read(times);
  if (typeof t === 'string') return { ok: false, reason: t };
  await getPool('operational').query(
    `INSERT INTO operational.my_reminders (account_id, at_minute, quiet_from, quiet_to) VALUES ($1, $2, $3, $4)
     ON CONFLICT (account_id) DO UPDATE SET at_minute = EXCLUDED.at_minute, quiet_from = EXCLUDED.quiet_from, quiet_to = EXCLUDED.quiet_to, captured_at = now()`, [accountId, t.at, t.from, t.to]);
  return { ok: true };
}
/** One of his phones, or a phone that is not there any more: either way it gets nothing from now on. */
export async function removePhone(accountId: string, h: string): Promise<void> {
  const r = await getPool('operational').query(`DELETE FROM operational.my_reminder_phones WHERE account_id = $1 AND endpoint_hash = decode($2, 'hex')`, [accountId, h]);
  if (r.rowCount) await auditEvent(accountId, 'reminders.phone_removed', {});
}
/** He logged out on this phone. No session is asked for: it may have run out. The address itself, which only this phone and the push
 *  service know, is the proof. An on-call person's alerts on the same phone stay (staff-push.ts). */
export async function forgetPhone(endpoint: string): Promise<{ alone: boolean }> {
  const op = getPool('operational'), h = hashOf(endpoint);
  await op.query('DELETE FROM operational.my_reminder_phones WHERE endpoint_hash = $1', [h]);
  return { alone: !(await op.query('SELECT 1 FROM operational.staff_alert_devices WHERE endpoint_hash = $1', [h])).rowCount };
}

async function toPhones(accountId: string, h?: string): Promise<boolean> {
  const op = getPool('operational');
  const { rows } = await op.query(`SELECT endpoint_hash, sub_enc FROM operational.my_reminder_phones WHERE account_id = $1 AND gone_at IS NULL AND ($2::text IS NULL OR endpoint_hash = decode($2, 'hex'))`, [accountId, h ?? null]);
  const sent = await Promise.all(rows.map(async (d) => {
    try {
      const r = await post(JSON.parse(decryptField(d.sub_enc)) as Sub, JSON.stringify({ k: 'mine', b: notices.lockScreenLine }), 'mine');
      if (r === 'gone') await op.query('UPDATE operational.my_reminder_phones SET gone_at = now() WHERE endpoint_hash = $1', [d.endpoint_hash]);
      return r === 'accepted';
    } catch { return false; } // one bad phone never stops the others
  }));
  return sent.includes(true);
}
export const testPhone = (accountId: string, h: string): Promise<boolean> => (reminderKey() ? toPhones(accountId, h) : Promise.resolve(false));

/** Every five minutes (hooks.server.ts). Returns whose phones were tried, for the tests only. */
export async function remindMen(now = new Date()): Promise<string[]> {
  if (!reminderKey()) return [];
  const { day, minute } = saNow(now), op = getPool('operational');
  const LIVE = `EXISTS (SELECT 1 FROM operational.my_reminder_phones p WHERE p.account_id = r.account_id AND p.gone_at IS NULL)
    AND EXISTS (SELECT 1 FROM operational.accounts a WHERE a.id = r.account_id AND a.deletion_requested_at IS NULL)`;
  const LOUD = `mod($1::int - r.quiet_from + ${DAY}, ${DAY}) >= mod(r.quiet_to - r.quiet_from + ${DAY}, ${DAY})`;
  const daily = await op.query(
    `UPDATE operational.my_reminders r SET last_day = $2 WHERE (r.last_day IS NULL OR r.last_day < $2::date) AND $1::int >= r.at_minute AND $1::int < r.at_minute + ${WINDOW} AND ${LOUD} AND ${LIVE}
        AND EXISTS (SELECT 1 FROM operational.notifications n WHERE n.account_id = r.account_id AND n.read_at IS NULL) RETURNING account_id AS id`, [minute, day]);
  // the reminder he switched on for a session, held until his quiet hours are over, and dropped once the session has begun
  const session = await op.query(
    `UPDATE operational.my_reminders r SET last_session_at = $2 WHERE ${LOUD} AND ${LIVE} AND EXISTS (
        SELECT 1 FROM operational.notifications n JOIN operational.bookings b ON b.id::text = n.ref
         WHERE n.account_id = r.account_id AND n.why = 'booking_reminder' AND n.read_at IS NULL AND n.created_at > r.last_session_at AND n.created_at <= $2 AND b.starts_at > $2) RETURNING account_id AS id`, [minute, now]);
  const men = [...new Set([...daily.rows, ...session.rows].map((r) => r.id as string))];
  for (let i = 0; i < men.length; i += 20) await Promise.all(men.slice(i, i + 20).map((id) => toPhones(id)));
  return men;
}
