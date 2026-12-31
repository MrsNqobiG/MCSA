import cfg from '../../../config/stuck-alerts.v0.json';
import { getPool, storeConfigured } from './db';
import { log } from './log';
import { env } from './private-env.js';
import { runOnce } from './run-once';
import { pushTo } from './staff-push';

/**
 * L951 (operator, 27 Dec 2026) — a request for a person that is still kept on a man's phone, unsent, rings the phones of the people who
 * run MCSA. The phone says so itself, without a name (src/lib/help-stuck.js); this only counts those reports and tells people.
 *   30 minutes: the main person, day or night. 2 hours: again, and the backup person too. Three or more at once: all admins, straight away.
 *   All admins too while those two are not named, or when no phone of theirs took it.
 *   (5 minutes shows on the admin's first page only; a day opens an incident that must be written up: monitor-core.js.)
 * Told means that a phone took it. Until one did, it is tried again every retryMinutes.
 * It reads reports with the monitor's credential, which cannot see who anybody is, and keeps counts only. Every number is a person's, in config.
 */
type Step = keyof typeof cfg.steps;
const STEPS = ['2h', 'many', '30m'] as const satisfies readonly Step[]; // the most serious first: who is due for two is told the first
/** Reports carry no running number (it would give his minute away), only the quarter of an hour they came in. So what was counted is kept as: up to which
 *  quarter, and how many in it and the one before (one may still be written while the next quarter begins). Reports deleted later change nothing. */
const QUARTER = `interval '15 minutes'`;
/** A report is stored under the start of its quarter, so one made 17 minutes ago can stand 31 minutes back: "the last half hour" reaches to the start of the quarter it began in, never less. */
const since = (now: string, seconds: string) => `date_bin(${QUARTER}, ${now}::timestamptz - make_interval(secs => ${seconds}), 'epoch')`;
type Row = { step: Step; seen_at: Date; seen_n: number; n: number; told_at: Date | null; tried_at: Date | null; took: number };
type Tell = (accountId: string, text: string) => Promise<boolean>;
const ring: Tell = (id, text) => pushTo(id, text, 'watch');
const ago = (now: Date, at: Date | null, minutes: number) => !at || at.getTime() <= now.getTime() - minutes * 60_000;

/** Every active admin, and the two named people if both are. */
async function people(): Promise<{ all: string[]; main: string | null; backup: string | null }> {
  const { rows } = await getPool('operational').query(`SELECT id, lower(handle) AS handle FROM operational.accounts WHERE role = 'admin' AND deletion_requested_at IS NULL ORDER BY id`);
  const find = (h: string | undefined) => (rows.find((r) => r.handle === h?.trim().toLowerCase())?.id as string | undefined) ?? null;
  const main = find(env.STUCK_ALERT_MAIN), backup = find(env.STUCK_ALERT_BACKUP);
  return main && backup && main !== backup ? { all: rows.map((r) => r.id), main, backup } : { all: rows.map((r) => r.id), main: null, backup: null };
}
type People = Awaited<ReturnType<typeof people>>;
const audience = (step: Step, p: People) => (!p.main || !p.backup || step === 'many' ? p.all : step === '2h' ? [p.main, p.backup] : [p.main]);

export async function stuckTick(now: Date = new Date(), tell: Tell = ring): Promise<{ told: number } | null> {
  if (!storeConfigured('monitor') || !storeConfigured('operational')) return null;
  const run = await runOnce('monitor', 'stuck-alerts', async (cl) => {
    const due: Row[] = [];
    for (const step of STEPS) {
      const was = (await cl.query(`SELECT * FROM monitor.stuck_alerts WHERE step = $1`, [step])).rows[0] as Row;
      const f = (await cl.query(
        `WITH r AS (SELECT at FROM analytics.events WHERE event = 'help_queue_stuck' AND props->>'ageBucket' = ANY($1) AND at >= least($2::timestamptz - ${QUARTER}, ${since('$4', '$5')})),
              m AS (SELECT greatest(max(at), $2) AS seen_at FROM r)
         SELECT m.seen_at, (SELECT count(*) FROM r WHERE at BETWEEN m.seen_at - ${QUARTER} AND m.seen_at)::int AS seen_n,
                ((SELECT count(*) FROM r WHERE at > $2) + greatest((SELECT count(*) FROM r WHERE at BETWEEN $2::timestamptz - ${QUARTER} AND $2) - $3::int, 0))::int AS fresh,
                (SELECT count(*) FROM r WHERE at >= ${since('$4', '$5')})::int AS at_once FROM m`,
        [cfg.steps[step].buckets, was.seen_at, was.seen_n, now, cfg.atOnceSeconds])).rows[0] as { seen_at: Date; seen_n: number; fresh: number; at_once: number };
      const unheard = was.told_at !== null && was.took === 0;
      const round = f.fresh > 0 && (step !== 'many' || f.at_once >= cfg.manyAtOnce) && (unheard || ago(now, was.told_at, cfg.againMinutes));
      if (!round && !(unheard && ago(now, was.tried_at, cfg.retryMinutes))) continue;
      due.push({ ...was, seen_at: f.seen_at, seen_n: f.seen_n, n: step === 'many' ? Math.max(f.at_once, unheard ? was.n : 0) : f.fresh + (unheard ? was.n : 0), told_at: round && !unheard ? now : was.told_at });
    }
    if (!due.length) return 0;
    const who = await people(), asked = new Map<string, Promise<boolean>>();
    const say = (row: Row, ids: string[]) => ids.map((id) => {
      if (!asked.has(id)) asked.set(id, tell(id, cfg.steps[row.step].text.replace('{n}', String(row.n))).catch(() => false)); // one message each, the most serious
      return asked.get(id)!;
    });
    for (const row of due) {
      const first = audience(row.step, who);
      let took = (await Promise.all(say(row, first))).filter(Boolean).length;
      if (!took && first.length < who.all.length) took = (await Promise.all(say(row, who.all))).filter(Boolean).length; // the named phones did not take it: everybody
      if (!took) log.error('stuck_alert_no_phone', { count: row.n });
      await cl.query(`UPDATE monitor.stuck_alerts SET seen_at = $2, seen_n = $3, n = $4, told_at = $5, tried_at = $6, took = $7 WHERE step = $1`, [row.step, row.seen_at, row.seen_n, row.n, row.told_at, now, took]);
    }
    return [...asked.values()].length;
  });
  return run.ran ? { told: run.result } : null;
}

/** For the admin's first page: what phones reported in the last half hour (up to a quarter more) by age, whether an alert has reached nobody, and what is still to be set up. */
export async function stuckView(now: Date = new Date()) {
  const mon = getPool('monitor');
  const [seen, unheard, day, who] = await Promise.all([
    mon.query(`SELECT props->>'ageBucket' AS age, count(*)::int AS n FROM analytics.events WHERE event = 'help_queue_stuck' AND at >= ${since('$1', '$2')} GROUP BY 1`, [now, cfg.atOnceSeconds]),
    mon.query(`SELECT min(told_at) AS since FROM monitor.stuck_alerts WHERE told_at IS NOT NULL AND took = 0`),
    mon.query(`SELECT opened_at FROM monitor.incidents WHERE detector = 'help_waited_a_day' AND status = 'open' ORDER BY opened_at LIMIT 1`),
    people()
  ]);
  const n = new Map(seen.rows.map((r) => [r.age as string, r.n as number]));
  return {
    ages: cfg.steps.many.buckets.map((age) => ({ age, n: n.get(age) ?? 0 })),
    unheardSince: (unheard.rows[0].since as Date | null)?.toISOString() ?? null,
    dayOpenSince: (day.rows[0]?.opened_at as Date | undefined)?.toISOString() ?? null,
    named: !!who.main
  };
}
export type StuckView = Awaited<ReturnType<typeof stuckView>>;
