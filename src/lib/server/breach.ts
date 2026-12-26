import cfg from '../../../config/breach-notice.v0.json';
import { getPool, storeConfigured } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { WHEN } from '$lib/sa-time';

/**
 * N64 (F240) — the breach file of an incident (Resilience AD6). The app counts the time and prepares two drafts. A person decides if it was
 * a breach, and a person tells the Regulator and the men. Admins only. No man's name and no man's words.
 */
export const WORDS = 600;
/** what can be touched, one per store (CLAUDE.md §2) */
export const TOUCHED = { operational: 'accounts, posts and messages between men', clinical: 'check-ins, requests for help and messages with a professional', analytics: 'numbers that are not tied to a man', audit: 'the log of what was done, without words', channel: 'WhatsApp sign-ups' } as const;
export type Store = keyof typeof TOUCHED; export const STORES = Object.keys(TOUCHED) as Store[];
export interface Facts { happened: string; stores: Store[]; men: string; done: string; todo: string }
export type Told = 'regulator' | 'men';
export type Out = 'ok' | 'gone' | 'bad_words' | 'bad_time' | 'decide_first' | 'facts_first' | 'same';
type Me = { accountId: string; role: string };
export interface File { title: string; started: string; found: string; closed: boolean; touched: 'unknown' | 'maybe' | 'no'; facts: Facts | null; decision: 'breach' | 'no_breach' | null; why: string | null; by: string | null; decidedAt: string | null; regulatorAt: string | null; menAt: string | null; delay: string | null }
const admin = (me: Me) => { if (me.role !== 'admin') throw new Error('forbidden'); };
const read = (b: Buffer | null): string | null => { if (!b) return null; try { return decryptField(b); } catch { return 'These words can not be read.'; } };
const facts = (b: Buffer | null): Facts | null => { const t = read(b); if (!t) return null; try { return JSON.parse(t); } catch { return null; } };
const text = (s: string) => { const t = s.replace(/\r\n/g, '\n').trim(); return t && t.length <= WORDS ? t : null; };

export async function breachFile(me: Me, id: string): Promise<File | null> {
  admin(me); const r = (await getPool('operational').query(`SELECT i.title_enc, i.started_at, i.opened_at, i.closed_at, i.personal_data, b.*, a.handle FROM operational.incidents i LEFT JOIN operational.breach_files b ON b.incident_id = i.id LEFT JOIN operational.accounts a ON a.id = b.decided_by WHERE i.id = $1`, [id])).rows[0]; if (!r) return null;
  const iso = (d: Date | null) => d?.toISOString() ?? null;
  return { title: read(r.title_enc)!, started: iso(r.started_at)!, found: iso(r.opened_at)!, closed: !!r.closed_at, touched: r.personal_data, facts: facts(r.facts_enc), decision: r.decision, why: read(r.why_enc), by: r.handle, decidedAt: iso(r.decided_at), regulatorAt: iso(r.regulator_at), menAt: iso(r.men_at), delay: read(r.delay_enc) };
}
/** The two drafts, or null until the facts are written. Every {gap} is filled, or the draft says it is not known. */
export function drafts(f: File, at: (iso: string) => string): { men: string; regulator: string } | null {
  if (!f.facts) return null; const v: Record<string, string> = { happened: f.facts.happened, touched: f.facts.stores.map((s) => TOUCHED[s]).join('; ') || 'not known yet', men: f.facts.men || 'not known yet', done: f.facts.done, todo: f.facts.todo, since: at(f.started), found: at(f.found) };
  const fill = (t: string) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? 'not known yet'); return { men: fill(cfg.men), regulator: fill(cfg.regulator) };
}
/** what the monitor put aside by itself: what set it off, since when, how many alerts. Record ids only, never a record. */
export async function packs(me: Me): Promise<{ what: string; since: string; alerts: number; rows: number[] }[]> {
  admin(me); if (!storeConfigured('monitor')) return [];
  return (await getPool('monitor').query(`SELECT trigger, opened_at, jsonb_array_length(alert_history) AS n, affected_record_ids AS ids FROM monitor.evidence_packs WHERE status = 'open' ORDER BY opened_at`)).rows.map((r) => ({ what: r.trigger, since: r.opened_at.toISOString(), alerts: r.n, rows: (r.ids as { auditLogId?: number }[]).flatMap((x) => (typeof x.auditLogId === 'number' ? [x.auditLogId] : [])) }));
}
type Row = { facts_enc: Buffer | null; decision: string | null; regulator_at: Date | null; men_at: Date | null; started_at: Date };
/** One change, with its step on the incident, while the incident is open and may touch men's data. */
async function change(me: Me, id: string, kind: string, ok: (r: Row) => Out, set: string, values: unknown[], words: string | null | ((r: Row) => string | null)): Promise<Out> {
  admin(me); const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN');
    const i = (await c.query(`SELECT started_at FROM operational.incidents WHERE id = $1 AND closed_at IS NULL AND personal_data = 'maybe' FOR UPDATE`, [id])).rows[0]; if (!i) { await c.query('ROLLBACK'); return 'gone'; }
    await c.query('INSERT INTO operational.breach_files (incident_id) VALUES ($1) ON CONFLICT DO NOTHING', [id]);
    const was: Row = { ...(await c.query('SELECT * FROM operational.breach_files WHERE incident_id = $1', [id])).rows[0], ...i }, no = ok(was); if (no !== 'ok') { await c.query('ROLLBACK'); return no; }
    const said = typeof words === 'function' ? words(was) : words;
    await c.query(`UPDATE operational.breach_files SET ${set} WHERE incident_id = $1`, [id, ...values]);
    await c.query('INSERT INTO operational.incident_steps (incident_id, by_id, kind, words_enc) VALUES ($1, $2, $3, $4)', [id, me.accountId, kind, said ? encryptField(said) : null]); await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, 'incident.breach', { incident: id, kind }); return 'ok'; // never the words
}
export async function saveFacts(me: Me, id: string, f: Facts): Promise<Out> {
  const happened = text(f.happened), done = text(f.done), todo = text(f.todo), men = f.men.trim(); if (!happened || !done || !todo || men.length > 60) return 'bad_words';
  return change(me, id, 'breach_facts', () => 'ok', 'facts_enc = $2', [encryptField(JSON.stringify({ happened, stores: STORES.filter((s) => f.stores.includes(s)), men, done, todo }))], null);
}
/** A person's yes or no, with why. It can be changed: what he said before stays on the incident. Not back to "no" once somebody was told. */
export async function decide(me: Me, id: string, breach: boolean, why: string): Promise<Out> {
  const t = text(why), d = breach ? 'breach' : 'no_breach'; if (!t) return 'bad_words';
  return change(me, id, breach ? 'breach_yes' : 'breach_no', (r) => (!r.facts_enc ? 'facts_first' : r.decision === d || (!breach && (r.regulator_at || r.men_at)) ? 'same' : 'ok'), 'decision = $2, why_enc = $3, decided_by = $4, decided_at = now()', [d, encryptField(t), me.accountId], t);
}
/** He told them himself, outside the app, at this time. A mistyped time can be put right while the incident is open: the time before stays on its steps. */
export async function told(me: Me, id: string, who: Told, at: Date): Promise<Out> {
  const col = who === 'men' ? 'men_at' : 'regulator_at'; if (Number.isNaN(at.getTime()) || at.getTime() > Date.now()) return 'bad_time';
  return change(me, id, `${who}_told`, (r) => (r.decision !== 'breach' ? 'decide_first' : r[col]?.getTime() === at.getTime() ? 'same' : at < r.started_at ? 'bad_time' : 'ok'), `${col} = $2`, [at], (r) => (r[col] ? `The time was put right. Before, it said ${WHEN.format(r[col])}.` : null));
}
export async function sayDelay(me: Me, id: string, why: string): Promise<Out> { const t = text(why); return t ? change(me, id, 'breach_delay', (r) => (r.decision !== 'breach' ? 'decide_first' : 'ok'), 'delay_enc = $2', [encryptField(t)], t) : 'bad_words'; }
