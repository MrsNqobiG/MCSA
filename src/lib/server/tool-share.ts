import { randomUUID } from 'node:crypto';
import cfg from '../../../config/tool-share.v0.json';
import { sum, type ToolCount } from '$lib/tool-count.js';
import { toolById } from '$lib/better-man-tools.js';
import { auditEvent } from './audit';
import { open, seal } from './crypto';
import { getPool } from './db';
import { beforeDecrypt } from './decrypt-guard';
import { recordConsent } from './identity';
import { lines, notify } from './notifications';
import { inCare } from './pro-task';

/**
 * F364 — PR-52 his tool use, with consent, and "Share with my pro" (BM-41). What he used stays on his phone; he sends a count when he chooses to.
 *  - To one professional whose care he is in. The newest takes the place of the one before. Each send records his yes with the words he saw ('tool_share').
 *  - Every opening by the professional goes through the decryption guard, which logs it first; the man sees it in his access log.
 *  - He stops: every count is closed to every professional, also if he says yes again later (as F139, F361). When the care ends it is closed too.
 *  - Facts only: nothing here looks for a pattern, scores or warns. No word or number of it reaches a log or a notice.
 * NOT decided: how long one is kept ⟦LAWYER-UNSIGNED⟧, and if this counts as clinical monitoring (gate tool-share-regulator).
 */
const BODY = 'tools.count', UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const TOOL_SHARE = cfg;
const cl = () => getPool('clinical'), op = () => getPool('operational');
interface Row { id: string; man_ref: string; pro_ref: string; body_enc: Buffer; sent_at: Date }
const read = (r: Row) => JSON.parse(open(BODY, r.id, r.body_enc)) as ToolCount;
const his = async (men: string[]) => new Map((await op().query(
  `SELECT a.id::text, (SELECT c.granted FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'tool_share' ORDER BY c.id DESC LIMIT 1) AS yes,
          (SELECT max(c.captured_at) FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'tool_share' AND NOT c.granted) AS no
     FROM operational.accounts a WHERE a.id = ANY($1::uuid[]) AND a.deletion_requested_at IS NULL`, [men])).rows.map((r) => [r.id as string, r as { yes: boolean | null; no: Date | null }]));
const stands = (h: { yes: boolean | null; no: Date | null } | undefined, sentAt: Date) => Boolean(h?.yes && (!h.no || sentAt > h.no));

// ---- the professional ----
export interface Shared { id: string; man: string; handle: string; at: Date }
/** What he may open now: sent by a man in his care who has not stopped it. */
export async function sharedWith(pro: string): Promise<Shared[]> {
  const men = await inCare('expert_account_id', pro); if (!men.length) return [];
  const ids = men.map((m) => m.man), who = new Map(men.map((m) => [m.man, m.handle]));
  const [rows, say] = await Promise.all([cl().query(`SELECT id::text, man_ref::text AS man, sent_at AS at FROM clinical.tool_shares WHERE pro_ref = $1 AND man_ref = ANY($2::uuid[]) ORDER BY sent_at DESC, id`, [pro, ids]), his(ids)]);
  return rows.rows.filter((r) => stands(say.get(r.man), r.at)).map((r) => ({ id: r.id, man: r.man, handle: who.get(r.man)!, at: r.at }));
}
export const shareDoor = async (pro: string, id: string): Promise<Shared | null> => (UUID.test(id) ? (await sharedWith(pro)).find((s) => s.id === id.toLowerCase()) ?? null : null);
export async function openShare(pro: string, id: string): Promise<{ ok: true; handle: string; at: Date; count: ToolCount } | { ok: false; reason: 'none' | 'held' | 'lockdown' | 'paused' | 'try_later' }> {
  const first = await shareDoor(pro, id); if (!first) return { ok: false, reason: 'none' };
  const d = await beforeDecrypt({ accountId: pro, role: 'expert' }, { kind: 'note', subject: first.man, reason: 'tools' }); if (!d.ok) return { ok: false, reason: d.held ? 'held' : d.lockdown ? 'lockdown' : d.paused ? 'paused' : 'try_later' };
  const s = await shareDoor(pro, id), row = s && ((await cl().query('SELECT * FROM clinical.tool_shares WHERE id = $1 AND pro_ref = $2', [s.id, pro])).rows[0] as Row | undefined);
  return s && row ? { ok: true, handle: s.handle, at: s.at, count: read(row) } : { ok: false, reason: 'none' }; // he may have stopped it, or sent a newer one, while it was being logged
}

// ---- the man ----
export interface MyTools { pros: { id: string; by: string }[]; sent: { to: string | null; at: string; open: boolean; count: ToolCount }[]; stopped: boolean }
export async function myToolShares(man: string): Promise<MyTools> {
  const [care, rows, say] = await Promise.all([inCare('member_account_id', man), cl().query(`SELECT id::text, man_ref::text, pro_ref::text, body_enc, sent_at FROM clinical.tool_shares WHERE man_ref = $1 ORDER BY sent_at DESC, id`, [man]), his([man])]), h = say.get(man), sent = rows.rows as Row[];
  const now = new Set(care.map((c) => c.pro)), names = new Map((await op().query('SELECT id::text, handle FROM operational.accounts WHERE id = ANY($1::uuid[]) AND deletion_requested_at IS NULL', [sent.map((s) => s.pro_ref)])).rows.map((r) => [r.id as string, r.handle as string]));
  return { stopped: h?.yes === false, pros: care.map((c) => ({ id: c.pro, by: c.by })), sent: sent.map((s) => ({ to: names.get(s.pro_ref) ?? null, at: s.sent_at.toISOString(), open: stands(h, s.sent_at) && now.has(s.pro_ref), count: read(s) })) };
}
const DAY = 86_400_000;
/** One row of whole numbers per tool we know, the right number of weeks, from a Monday that fits; anything else is not a count of ours. */
function fits(c: ToolCount): boolean {
  const from = Date.parse(`${c.from}T00:00:00Z`), age = (Date.now() - from) / DAY, w = cfg.weeks;
  return new Date(from).getUTCDay() === 1 && age > (w - 1) * 7 - 2 && age < w * 7 + 2 && c.tools.length > 0 && new Set(c.tools.map((t) => t.tool)).size === c.tools.length
    && c.tools.every((t) => toolById(t.tool) && t.n.length === w && t.n.every((n) => Number.isInteger(n) && n >= 0 && n <= 999) && sum(t.n) > 0);
}
export async function sendTools(man: string, pro: string, count: ToolCount): Promise<{ ok: true } | { ok: false; reason: 'none' | 'empty' }> {
  if (!fits(count)) return { ok: false, reason: 'empty' };
  const to = (await inCare('member_account_id', man)).find((c) => c.pro === pro.toLowerCase())?.pro; if (!to) return { ok: false, reason: 'none' };
  await recordConsent(man, 'tool_share', true);
  const id = randomUUID(), body = seal(BODY, id, JSON.stringify({ from: count.from, tools: count.tools.map(({ tool, n }) => ({ tool, n })) })), c = await cl().connect();
  try {
    await c.query('BEGIN');
    await c.query(`SELECT pg_advisory_xact_lock(hashtextextended($1, 364))`, [`${man}:${to}`]); // two sends at once: the later one stays
    await c.query('DELETE FROM clinical.tool_shares WHERE man_ref = $1 AND pro_ref = $2', [man, to]);
    // clock_timestamp: after the yes recorded just above, whatever the order of the transactions
    await c.query('INSERT INTO clinical.tool_shares (id, man_ref, pro_ref, body_enc, sent_at) VALUES ($1, $2, $3, $4, clock_timestamp())', [id, man, to, body]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(man, 'tools.sent', { shareId: id }); void notify(to, 'System', lines.toolsSent(), null, 'toolsSent').catch(() => {}); return { ok: true };
}
/** Stop: his no is kept, and from then nobody may open one. */
export const stopTools = (man: string) => recordConsent(man, 'tool_share', false);

/** s23 */
export async function toolSharesExport(man: string) { const m = await myToolShares(man); return { sent: m.sent.map((s) => ({ to: s.to, at: s.at, openToThem: s.open, weeksFrom: s.count.from, tools: s.count.tools.map((t) => ({ tool: toolById(t.tool)?.name ?? t.tool, timesEachWeek: t.n })) })), youStoppedIt: m.stopped }; }
/** s24: with either account */
export const forgetToolShares = async (id: string): Promise<void> => { await cl().query('DELETE FROM clinical.tool_shares WHERE $1::uuid IN (man_ref, pro_ref)', [id]); };
