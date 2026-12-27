import cfg from '../../../config/moderator-alerts.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { log } from './log';
import { background } from './shutdown';
import { pushTo } from './staff-push';

/**
 * MD-24 (L979) — a moderator is told on his own phone that something waits: a report, a held post, a second look. OPERATIONAL store. Off until he
 * turns it on. The line never says what it is. A man who presses for help is another road (alert-outbox.ts): nothing here knows about it, and this
 * alert has a place of its own on the phone, so it never takes the place of "someone is waiting for a person".
 */
export const KINDS = ['report', 'held', 'look'] as const;
export type Kind = (typeof KINDS)[number];
export interface Settings { kinds: Kind[]; from: number | null; to: number | null }
export const LINE = cfg.line;
const op = () => getPool('operational');

export async function settingsOf(me: string): Promise<Settings> {
  const r = (await op().query('SELECT kinds, quiet_from, quiet_to FROM operational.moderator_alerts WHERE account_id = $1', [me])).rows[0];
  return r ? { kinds: r.kinds, from: r.quiet_from, to: r.quiet_to } : { kinds: [], from: null, to: null };
}
const hour = (h: number | null) => h === null || (Number.isInteger(h) && h >= 0 && h <= 23);
export async function saveSettings(me: string, s: { kinds: readonly string[]; from: number | null; to: number | null }): Promise<boolean> {
  if (s.kinds.some((k) => !(KINDS as readonly string[]).includes(k)) || !hour(s.from) || !hour(s.to) || (s.from === null) !== (s.to === null) || (s.from !== null && s.from === s.to)) return false;
  await op().query(`INSERT INTO operational.moderator_alerts (account_id, kinds, quiet_from, quiet_to) VALUES ($1, $2, $3, $4)
    ON CONFLICT (account_id) DO UPDATE SET kinds = EXCLUDED.kinds, quiet_from = EXCLUDED.quiet_from, quiet_to = EXCLUDED.quiet_to, captured_at = now()`, [me, KINDS.filter((k) => s.kinds.includes(k)), s.from, s.to]);
  await auditEvent(me, 'staff.alerts_set', {}); // that he changed them, not to what
  return true;
}

/** `not`: the man it is about and the one who sent it. The turn is taken in the database, so many things at the same moment are one line. */
export async function tellModerators(kind: Kind, not: readonly (string | null)[], now = new Date()): Promise<void> {
  const h = Number(new Intl.DateTimeFormat('en-ZA', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Africa/Johannesburg' }).format(now));
  const { rows } = await op().query(
    `UPDATE operational.moderator_alerts m SET last_told_at = now() FROM operational.accounts a
      WHERE a.id = m.account_id AND a.role IN ('moderator', 'admin') AND a.mfa_totp_enc IS NOT NULL AND a.deletion_requested_at IS NULL AND $1 = ANY(m.kinds) AND NOT (a.id = ANY($2::uuid[]))
        AND (m.last_told_at IS NULL OR m.last_told_at <= now() - make_interval(mins => $4))
        AND NOT COALESCE(CASE WHEN m.quiet_from < m.quiet_to THEN $3 >= m.quiet_from AND $3 < m.quiet_to ELSE $3 >= m.quiet_from OR $3 < m.quiet_to END, false)
        AND NOT EXISTS (SELECT 1 FROM operational.staff_shifts s WHERE s.account_id = a.id AND s.rest_until > now())
        AND EXISTS (SELECT 1 FROM operational.staff_alert_devices d WHERE d.account_id = a.id AND d.gone_at IS NULL)
      RETURNING m.account_id`, [kind, not.filter(Boolean), h, cfg.gapMinutes]);
  await Promise.all(rows.map(async ({ account_id: id }) => {
    // it did not go out: the next thing that comes in may try again
    if (!(await pushTo(id, LINE, 'queue').catch(() => false))) await op().query('UPDATE operational.moderator_alerts SET last_told_at = NULL WHERE account_id = $1', [id]);
  }));
}
/** From a man's own press: he never waits for it, and it never fails his press. */
export const tellSoon = (kind: Kind, not: readonly (string | null)[]): void => { background(() => tellModerators(kind, not).catch(() => { log.error('moderator_alert_failed', {}); })); };
