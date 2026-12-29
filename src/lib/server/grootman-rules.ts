import cfg from '../../../config/grootman-rules.v0.json';
import grootman from '../../../config/grootman.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';

/** GM-27 Grootman rules and GM-31 What's recorded about me (F158). Both his own only. */
export const RULES = {
  version: cfg.version, later: cfg.later, open: cfg.open,
  rules: cfg.rules.map((r) => ({ head: r.head, lines: r.lines.map((l) => l.replace('{most}', String(grootman.startsWithAtMost))) }))
};
const CHANGED = cfg.changed as Record<string, string>;

export interface RulesRead { version: number; at: string }
export async function rulesRead(me: string): Promise<RulesRead | null> {
  const r = (await getPool('operational').query('SELECT version, read_at FROM operational.grootman_rules_read WHERE grootman_id = $1', [me])).rows[0];
  return r ? { version: r.version, at: r.read_at.toISOString() } : null;
}
/** What changed since he last said he had read them; nothing when he never has (then all of it is new to him). */
export const changedSince = (version: number, now = cfg.version, lines = CHANGED): string[] =>
  Array.from({ length: Math.max(0, now - version) }, (_, i) => lines[String(version + 1 + i)]).filter(Boolean);

/** walks with men, has done, or is asked to now: the man these rules are for */
const IS_GROOT = `(EXISTS (SELECT 1 FROM operational.mentorship m WHERE m.grootman_id = $1) OR EXISTS (SELECT 1 FROM operational.grootman_matches x WHERE x.grootman_id = $1 AND x.closed_at IS NULL))`;
export const isGrootman = async (me: string): Promise<boolean> => (await getPool('operational').query(`SELECT ${IS_GROOT} AS yes`, [me])).rows[0].yes;

/** He has read this version. `version` is the one that was on his screen: an older one is not taken for the new one. Once per version. */
export async function readRules(me: string, version: number): Promise<'ok' | 'changed' | 'not_grootman'> {
  if (!(await isGrootman(me))) return 'not_grootman';
  if (version !== cfg.version) return 'changed';
  const r = await getPool('operational').query(
    `INSERT INTO operational.grootman_rules_read AS r (grootman_id, version) VALUES ($1, $2)
       ON CONFLICT (grootman_id) DO UPDATE SET version = EXCLUDED.version, read_at = now(), captured_at = now() WHERE r.version < EXCLUDED.version`, [me, version]);
  if (r.rowCount) await auditEvent(me, 'grootman.rules_read', { version });
  return 'ok';
}

/** What he did as a grootman, in plain words. No man is named and nothing a man wrote is here: the log never held it. */
export const DID: Record<string, string> = {
  'grootman.match_waiting': 'You said yes to walking with a man, or to a grootman for yourself',
  'grootman.match_paired': 'You said yes, and the two of you were paired',
  'grootman.match_no': 'You said no to a pairing',
  'grootman.check_in_suggested': 'You suggested a time to talk',
  'grootman.check_in_agreed': 'You said yes to a time to talk',
  'grootman.check_in_called_off': 'You called off a time to talk',
  'grootman.task_set': 'You set a man a task',
  'grootman.task_removed': 'You took a task off',
  'grootman.task_confirmed': 'You confirmed a man did a task',
  'goal.cosigned': 'You co-signed a goal',
  'goal.answered': 'You answered a goal without co-signing it',
  'grootman.break_started': 'You started a break, or changed its day',
  'grootman.break_ended': 'You came back from a break',
  'grootman.step_back': 'You stepped back',
  'grootman.step_back_undone': 'You undid stepping back',
  'grootman.warning_look_asked': 'You asked for a second look at a warning',
  'grootman.look_asked': 'You asked for a second look at your role ending',
  'huddle.taken_down': 'You took down words in a huddle, because they could point to a man',
  'huddle.own_taken_down': 'You took down your own words in a huddle',
  'grootman.crew_backup_on': 'You offered to be a crew\'s backup',
  'grootman.crew_backup_off': 'You stopped being a crew\'s backup',
  'grootman.rules_read': 'You read the grootman rules',
  'staff.choice': 'You answered one of your choices'
};
const PAGE = 50;
export interface LogPage { lines: { at: string; did: string }[]; older: string | null }
/** His own lines, newest first, a page at a time. `before` is the last line he has. */
export async function myRoleLog(me: string, before: string | null = null): Promise<LogPage> {
  const { rows } = await getPool('audit').query(
    `SELECT l.id::text AS place, l.at, l.event_type FROM audit.log l WHERE l.actor = $1 AND l.event_type = ANY($2) AND ($3::bigint IS NULL OR l.id < $3::bigint) ORDER BY l.id DESC LIMIT $4`,
    [me, Object.keys(DID), before, PAGE + 1]);
  const lines = rows.slice(0, PAGE);
  return { lines: lines.map((r) => ({ at: r.at.toISOString(), did: DID[r.event_type] })), older: rows.length > PAGE ? lines[PAGE - 1].place : null };
}

/** N106 (F161): what he did, for his goodbye. His own numbers, shown to him only, next to nobody else's. */
export async function whatHeDid(me: string): Promise<{ men: number; goals: number; tasks: number }> {
  const [m, a] = await Promise.all([
    getPool('operational').query('SELECT count(*)::int AS n FROM operational.mentorship WHERE grootman_id = $1', [me]),
    getPool('audit').query(`SELECT count(*) FILTER (WHERE l.event_type = 'goal.cosigned')::int AS goals, count(*) FILTER (WHERE l.event_type = 'grootman.task_confirmed')::int AS tasks FROM audit.log l WHERE l.actor = $1 AND l.event_type IN ('goal.cosigned', 'grootman.task_confirmed')`, [me])]);
  return { men: m.rows[0].n, goals: a.rows[0].goals, tasks: a.rows[0].tasks };
}
