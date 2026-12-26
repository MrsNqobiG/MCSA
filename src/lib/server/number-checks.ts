/**
 * AD-08, AD-09 — who checked which help line, how and when. A record and nothing else: it changes no number, no label and no help
 * card. Those change only in the build, by hand, with the source beside them (docs/extracted/overrides).
 */
import cfg from '../../../config/number-checks.v0.json';
import { crisisLines } from '$lib/generated/crisis-lines';
import { getPool } from './db';
import { auditEvent } from './audit';

export type How = 'dialled' | 'official_source';
export const RESULTS: Record<How, Record<string, string>> = {
  dialled: { as_described: 'Answered, and it is what we say it is', wrong_service: 'Answered, but it is a different service', no_answer: 'No answer' },
  official_source: { matches: 'The number matches the official source', does_not_match: 'The number does not match' }
};
const PASSED = ['as_described', 'matches'];
const howFor = (name: string): How => (cfg.officialSource.includes(name) ? 'official_source' : 'dialled');
export const mayRecord = (role: string): boolean => (cfg.recordBy as string[]).includes(role);

export type Check = { name: string; how: How; result: string; at: Date; sourceName: string | null; sourceDate: string | null; note: string | null; by: string | null; recordedAt: Date };
const SELECT = `SELECT c.line_href AS href, c.line_name AS name, c.how, c.result, c.checked_at AS at, c.source_name AS "sourceName", to_char(c.source_date, 'YYYY-MM-DD') AS "sourceDate",
  c.note, a.handle AS by, c.recorded_at AS "recordedAt" FROM operational.line_checks c LEFT JOIN operational.accounts a ON a.id = c.checked_by`;

export type Line = { index: number; name: string; what: string; number: string; href: string; how: How; state: 'unchecked' | 'passed' | 'failed'; last: Check | null };
/** Every line on the card, with the newest check of the number it has now. */
export async function lineList(): Promise<Line[]> {
  const rows = (await getPool('operational').query(`SELECT DISTINCT ON (x.href) x.* FROM (${SELECT}) x ORDER BY x.href, x.at DESC, x."recordedAt" DESC`)).rows as (Check & { href: string })[];
  return crisisLines.map((l, index) => {
    const last = rows.find((r) => r.href === l.href) ?? null;
    return { index, name: l.name, what: l.what, number: l.number, href: l.href, how: howFor(l.name), state: !last ? 'unchecked' : PASSED.includes(last.result) ? 'passed' : 'failed', last };
  });
}
// ponytail: no paging; a few checks a month. Page it if it ever passes a thousand
export const checkLog = async (): Promise<Check[]> => (await getPool('operational').query(`${SELECT} ORDER BY c.checked_at DESC, c.recorded_at DESC LIMIT 1000`)).rows;

type Input = { line: number; /** the number the form showed */ href: string; by: string; role: string; at: Date; result: string; sourceName?: string; sourceDate?: string; note?: string };
/** A day that exists. Date alone reads 31 February as 3 March. */
export const isDay = (d: string): boolean => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const today = () => new Date(Date.now() + 2 * 3_600_000).toISOString().slice(0, 10); // South African time

export async function recordCheck(i: Input): Promise<{ ok: true } | { ok: false; reason: 'off' | 'changed' | 'invalid' | 'source_needed' | 'source_date' }> {
  if (!mayRecord(i.role)) return { ok: false, reason: 'off' };
  const line = Number.isInteger(i.line) ? crisisLines[i.line] : undefined;
  if (!line || !(+i.at <= Date.now())) return { ok: false, reason: 'invalid' };
  if (line.href !== i.href) return { ok: false, reason: 'changed' };
  const how = howFor(line.name), sourceName = i.sourceName?.trim().slice(0, 200) || null, official = how === 'official_source';
  if (!Object.hasOwn(RESULTS[how], i.result)) return { ok: false, reason: 'invalid' };
  if (official && (!sourceName || !i.sourceDate)) return { ok: false, reason: 'source_needed' };
  if (official && (!isDay(i.sourceDate as string) || (i.sourceDate as string) > today())) return { ok: false, reason: 'source_date' };
  await getPool('operational').query(
    `INSERT INTO operational.line_checks (line_href, line_name, how, result, checked_at, source_name, source_date, note, checked_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [line.href, line.name, how, i.result, i.at, official ? sourceName : null, official ? i.sourceDate : null, i.note?.trim().slice(0, 500) || null, i.by]);
  await auditEvent(i.by, 'line.checked', { line: line.name, how, result: i.result });
  return { ok: true };
}

/** A cell that starts like a formula is kept as text when the file is opened in a spreadsheet. */
const cell = (v: unknown) => { const s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export const toCsv = (log: Check[]): string => [['line', 'how', 'result', 'checked at', 'source', 'source date', 'note', 'checked by', 'recorded at'].map(cell).join(','),
  ...log.map((c) => [c.name, c.how, c.result, c.at, c.sourceName, c.sourceDate, c.note, c.by, c.recordedAt].map(cell).join(','))].join('\r\n') + '\r\n';
