import { createHash, randomUUID } from 'node:crypto';
import { generateRequestDetails } from 'web-push';
import { z } from 'zod';
import cfg from '../../../config/alerting.v0.json';
import { getPool } from './db';
import { canOpen, open, seal, wouldOpen } from './crypto';
import { auditEvent } from './audit';

/**
 * SG4 — real push alerts for on-call staff (operator, 23 Dec 2026). The outbox (alert-outbox.ts) decides who is told and
 * when; this file only carries one fixed, content-free line to one person's own phones.
 *   - Only the push services in config may be called: a browser hands us the address, so without the list a staff account
 *     could point this server at any address. No redirect is followed.
 *   - Every call ends after sendTimeoutMs. A service that keeps failing is left alone for breakerSeconds.
 *   - "Accepted" means the push service took it, nothing more. The phone itself reports shown and opened (service-worker.ts).
 *   - 404/410: that phone no longer takes alerts. It is marked, never retried, and its owner and the admin see it.
 * Encryption and signing are the library's (web-push, pinned); the call is fetch, for a limit on the WHOLE call.
 */
const mode = () => process.env.ALERT_SENDER ?? 'none';
const Subscription = z.object({
  endpoint: z.string().max(1000).refine(pushHostAllowed),
  keys: z.object({ p256dh: z.string().regex(/^[\w-]{87}=?$/), auth: z.string().regex(/^[\w-]{22}={0,2}$/) })
});
type Sub = z.infer<typeof Subscription>;
type Row = { id: string; endpoint_hash: Buffer; sub_enc: Buffer };

export function pushHostAllowed(endpoint: string): boolean {
  let u: URL;
  try { u = new URL(endpoint); } catch { return false; }
  return u.protocol === 'https:' && !u.port && !u.username && !u.password
    && cfg.pushHosts.some((h) => (h.startsWith('*.') ? u.hostname.endsWith(h.slice(1)) : u.hostname === h));
}

function vapid() {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject } = process.env;
  return publicKey && privateKey && subject ? { publicKey, privateKey, subject } : null;
}
/** The key a browser needs to subscribe; null while this server cannot send. */
export const pushPublicKey = () => (mode() === 'none' ? null : vapid()?.publicKey ?? null);

const breakers = new Map<string, { fails: number; until: number }>();
export const _resetBreakers = () => breakers.clear();

export type AlertKind = 'alert' | 'reply'; // M21: a reply never replaces a waiting "someone is waiting" alert
async function post(sub: Sub, payload: string, kind: AlertKind = 'alert'): Promise<'accepted' | 'gone' | 'failed'> {
  if (mode() === 'fake') return 'accepted';
  const keys = vapid();
  if (mode() !== 'push' || !keys || !pushHostAllowed(sub.endpoint)) return 'failed';
  const host = new URL(sub.endpoint).hostname;
  const b = breakers.get(host) ?? { fails: 0, until: 0 };
  if (b.until > Date.now()) return 'failed';
  let status = 0;
  try {
    // kept by the service until the next reminder is due, so a phone that was off a few minutes is still told, and one off longer gets the next reminder; the topic keeps only the newest
    const d = generateRequestDetails(sub, payload, { vapidDetails: keys, TTL: cfg.remindEverySeconds, urgency: 'high', topic: kind === 'reply' ? 'staff-reply' : 'staff-alert' });
    const headers = Object.fromEntries(Object.entries(d.headers).filter(([k]) => k.toLowerCase() !== 'content-length').map(([k, v]) => [k, String(v)]));
    const res = await fetch(d.endpoint, { method: 'POST', headers, body: new Uint8Array(d.body), redirect: 'manual', signal: AbortSignal.timeout(cfg.sendTimeoutMs) });
    status = res.status;
    void res.body?.cancel().catch(() => {});
  } catch { /* no answer in time, or no connection: status stays 0 */ }
  const down = status === 0 || status === 429 || status >= 500; // the service, not this one phone
  b.fails = down ? b.fails + 1 : 0;
  if (b.fails >= cfg.breakerFailures) b.until = Date.now() + cfg.breakerSeconds * 1000; // one more failure after the pause reopens it
  breakers.set(host, b);
  if (status === 404 || status === 410) return 'gone';
  return status >= 200 && status < 300 ? 'accepted' : 'failed';
}

async function toDevice(d: Row, text: string, kind: AlertKind = 'alert'): Promise<boolean> {
  const op = getPool('operational'), ref = d.endpoint_hash.toString('hex');
  if (!canOpen('staff.alert.device', ref, d.sub_enc)) { // counted. Marked as tried, so his page never goes on showing an older alert that worked; not as gone: it works again when the key is back
    await op.query(`UPDATE operational.staff_alert_devices SET last_token = NULL, sent_at = now() WHERE id = $1`, [d.id]);
    return false;
  }
  const token = randomUUID();
  // recorded first: the phone can answer "shown" before the push service answers us
  await op.query(`UPDATE operational.staff_alert_devices SET last_token = $2, sent_at = now() WHERE id = $1`, [d.id, token]);
  const r = await post(JSON.parse(open('staff.alert.device', ref, d.sub_enc)) as Sub, JSON.stringify({ t: token, b: text, ...(kind === 'reply' ? { k: kind } : {}) }), kind);
  if (r === 'accepted') await op.query(`UPDATE operational.staff_alert_devices SET accepted_at = now() WHERE id = $1`, [d.id]);
  if (r === 'gone') await op.query(`UPDATE operational.staff_alert_devices SET gone_at = now() WHERE id = $1`, [d.id]);
  return r === 'accepted';
}

/** One line to every working phone of one person. True when at least one push service accepted it. */
export async function pushTo(accountId: string, text: string, kind: AlertKind = 'alert'): Promise<boolean> {
  const { rows } = await getPool('operational').query(`SELECT id, endpoint_hash, sub_enc FROM operational.staff_alert_devices WHERE account_id = $1 AND gone_at IS NULL`, [accountId]);
  return (await Promise.all((rows as Row[]).map((d) => toDevice(d, text, kind).catch(() => false)))).includes(true); // one bad phone never stops the others
}

/** L942: can an alert leave for this phone at all? */
const opens = (d: { endpoint_hash: Buffer; sub_enc: Buffer }) => wouldOpen('staff.alert.device', d.endpoint_hash.toString('hex'), d.sub_enc);
const hashOf = (endpoint: string) => createHash('sha256').update(endpoint).digest();
const labelOf = (ua: string) => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android phone' : 'Computer');

/** Add this phone. `old` is the address the same browser held before, which it has just given up. */
export async function addDevice(accountId: string, input: { subscription: unknown; old?: unknown; userAgent: string }): Promise<'added' | 'bad' | 'too_many'> {
  const p = Subscription.safeParse(input.subscription);
  if (!p.success) return 'bad';
  const hash = hashOf(p.data.endpoint), sealed = seal('staff.alert.device', hash.toString('hex'), JSON.stringify(p.data)); // first: with no key this throws, and then nothing may be taken off his list
  const op = await getPool('operational').connect();
  let r: { rowCount: number | null };
  try {
    await op.query('BEGIN');
    if (typeof input.old === 'string' && input.old) await op.query(`DELETE FROM operational.staff_alert_devices WHERE endpoint_hash = $1 AND account_id = $2`, [hashOf(input.old), accountId]);
    // a phone belongs to whoever added it last: a shared phone must not go on telling the person before
    r = await op.query(
      `INSERT INTO operational.staff_alert_devices (account_id, endpoint_hash, sub_enc, label)
       SELECT $1, $2, $3, $4 WHERE (SELECT count(*) FROM operational.staff_alert_devices WHERE account_id = $1 AND endpoint_hash <> $2) < $5
       ON CONFLICT (endpoint_hash) DO UPDATE SET account_id = EXCLUDED.account_id, sub_enc = EXCLUDED.sub_enc, label = EXCLUDED.label, created_at = now(),
         last_token = NULL, sent_at = NULL, accepted_at = NULL, shown_at = NULL, opened_at = NULL, gone_at = NULL`,
      [accountId, hash, sealed, labelOf(input.userAgent), cfg.maxDevices]);
    await op.query('COMMIT');
  } catch (e) { await op.query('ROLLBACK').catch(() => {}); throw e; } finally { op.release(); }
  if (!r.rowCount) return 'too_many';
  await auditEvent(accountId, 'staff.alert_device_added', {});
  return 'added';
}

export async function removeDevice(accountId: string, id: string): Promise<boolean> {
  const r = await getPool('operational').query(`DELETE FROM operational.staff_alert_devices WHERE id = $1 AND account_id = $2`, [id, accountId]);
  if (r.rowCount) await auditEvent(accountId, 'staff.alert_device_removed', {});
  return !!r.rowCount;
}

export async function testDevice(accountId: string, id: string): Promise<boolean> {
  const { rows } = await getPool('operational').query(`SELECT id, endpoint_hash, sub_enc FROM operational.staff_alert_devices WHERE id = $1 AND account_id = $2 AND gone_at IS NULL`, [id, accountId]);
  return rows.length ? toDevice(rows[0] as Row, cfg.testText) : false;
}

export type Device = { id: string; label: string; added: string; gone: boolean; lost: boolean; sent: string | null; accepted: boolean; shown: boolean; opened: boolean };
export async function devicesOf(accountId: string): Promise<Device[]> {
  const { rows } = await getPool('operational').query(
    `SELECT id, label, created_at, sent_at, endpoint_hash, sub_enc, gone_at IS NOT NULL AS gone, COALESCE(accepted_at >= sent_at, false) AS accepted,
            COALESCE(shown_at >= sent_at, false) AS shown, COALESCE(opened_at >= sent_at, false) AS opened
       FROM operational.staff_alert_devices WHERE account_id = $1 ORDER BY created_at`, [accountId]);
  return rows.map((r) => ({ id: r.id, label: r.label, added: r.created_at.toISOString(), gone: r.gone, lost: !opens(r as Row), sent: r.sent_at?.toISOString() ?? null, accepted: r.accepted, shown: r.shown, opened: r.opened }));
}

/** Whether any phone of his can be told that someone is waiting. */
export const canBeTold = async (accountId: string): Promise<boolean> => !!pushPublicKey() && (await devicesOf(accountId)).some((d) => !d.gone && !d.lost);

/** For the admin: everyone the ladder would alert now who has no working phone. Handles only. */
export async function unreachable(): Promise<{ handle: string; why: 'on call' | 'backup' | 'escalation' }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT a.id, a.handle, CASE WHEN a.role = $1 THEN 'escalation' WHEN o.is_backup THEN 'backup' ELSE 'on call' END AS why
       FROM operational.accounts a LEFT JOIN operational.on_call o ON o.account_id = a.id
      WHERE a.deletion_requested_at IS NULL AND (a.role = $1 OR (o.active AND a.role = 'expert' AND a.expert_status = 'verified'))
      ORDER BY why, a.handle`, [cfg.escalationRole]);
  const phones = (await getPool('operational').query(`SELECT account_id, endpoint_hash, sub_enc FROM operational.staff_alert_devices WHERE gone_at IS NULL AND account_id = ANY($1::uuid[])`, [rows.map((r) => r.id)])).rows;
  const reached = new Set(phones.filter((d) => opens(d)).map((d) => d.account_id));
  return rows.filter((r) => !reached.has(r.id)).slice(0, 100).map(({ handle, why }) => ({ handle, why }));
}

/** The phone's own word, by the one-time token only it was sent. A token replaced by a newer alert counts for nothing. */
export async function recordReceipt(token: string, what: 'shown' | 'opened'): Promise<void> {
  await getPool('operational').query(
    what === 'shown' ? `UPDATE operational.staff_alert_devices SET shown_at = now() WHERE last_token = $1`
      : `UPDATE operational.staff_alert_devices SET opened_at = now(), shown_at = CASE WHEN shown_at >= sent_at THEN shown_at ELSE now() END WHERE last_token = $1`, [token]);
}
