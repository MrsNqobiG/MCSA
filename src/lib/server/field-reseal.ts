import { getPool } from './db';
import { createHash } from 'node:crypto';
import { readLost, type LostValue } from './lost-values';
import { isCurrent, keyIds, LOST_FOR_GOOD, open, readsOldFormat, seal, wouldOpen, writesMcs2, type FieldPurpose } from './crypto';
import { sealMood } from './mood-cipher';

/**
 * Key rotation, part B: the re-seal tool (tools/rekey-fields.mjs runs it, never the app). Every stored field value that is
 * not already MCS2 under the active key (a v1 value from before part A, or one sealed under an older key) is opened and
 * sealed anew, bound to its own column and row, under the active key.
 *  - Counting is the default; only `apply` writes. Both decrypt every value, so both need a reason and who asked, both are
 *    in the audit log BEFORE the first value is read, and both raise the monitor's bulk-decryption alert. No audit store: no run.
 *    They are not `clinical.decrypt` entries: those count towards the lockdown that stops experts reading live requests.
 *  - It passes the staff reading limit (operator, 27 Dec: "Yes, that tool only"; CLAUDE.md §12.5) and nothing else does: no
 *    page, job, route or account can start it. A security lockdown still stops it, before a run and before each page of values.
 *  - One run at a time. Each write is a compare-and-swap on the value that was read: a value the app changed meanwhile is
 *    left as the app left it (counted, never overwritten with older words).
 *  - A value that does not open is left untouched and counted. Its content, row and account are never logged.
 *  - Two columns can't be re-sealed: the database refuses any change to the words of an asked question, or to an answered
 *    one (0053, on purpose). They are opened and counted as `kept`, never written, so an old key they need is never
 *    reported as ready to retire. Letting a re-seal through is a change to that rule, for the operator to decide.
 *  - A v1 value that someone copied into another row before the run opens there, and the run then binds it to that row. v1
 *    can't show this. Only staff re-enrolling their second factor settles it for the values where it matters most.
 * The MFA half-sign-in token (auth.mfa_pending) is a ten-minute cookie, never stored, so it has no column here.
 */
type Store = 'clinical' | 'operational';
export interface FieldColumn {
  purpose: FieldPurpose;
  store: Store;
  table: string;
  column: string;
  key: string; // the row's paging key
  /** the row reference the value is sealed to (always lower-case text, as the writers use it) */
  ref: string;
  /** the database refuses any change to this value (0053): counted, never written */
  neverChanges?: true;
}

export const COLUMNS: readonly FieldColumn[] = Object.freeze([
  { purpose: 'crisis.ticket.content', store: 'clinical', table: 'clinical.crisis_tickets', column: 'content_enc', key: 'id', ref: 'id' },
  { purpose: 'care.message.content', store: 'clinical', table: 'clinical.care_messages', column: 'body_enc', key: 'id', ref: 'id' },
  { purpose: 'expert.question.content', store: 'clinical', table: 'clinical.expert_questions', column: 'question_enc', key: 'id', ref: 'id', neverChanges: true },
  { purpose: 'expert.answer.content', store: 'clinical', table: 'clinical.expert_questions', column: 'answer_enc', key: 'id', ref: 'id', neverChanges: true },
  { purpose: 'clinical.checkin.mood', store: 'clinical', table: 'clinical.checkins', column: 'mood_enc', key: 'id', ref: 'id' },
  { purpose: 'expert.registration', store: 'operational', table: 'operational.expert_profiles', column: 'registration_number_enc', key: 'account_id', ref: 'account_id' },
  { purpose: 'auth.totp_secret', store: 'operational', table: 'operational.accounts', column: 'mfa_totp_enc', key: 'id', ref: 'id' },
  { purpose: 'grootman.goal.title', store: 'operational', table: 'operational.goal_shares', column: 'title_enc', key: 'id', ref: 'id' },
  { purpose: 'grootman.goal.step', store: 'operational', table: 'operational.goal_shares', column: 'step_enc', key: 'id', ref: 'id' },
  { purpose: 'grootman.goal.tweak', store: 'operational', table: 'operational.goal_shares', column: 'tweak_enc', key: 'id', ref: 'id' },
  { purpose: 'plan.backer.title', store: 'operational', table: 'operational.plan_backers', column: 'title_enc', key: 'id', ref: 'id' },
  { purpose: 'plan.backer.step', store: 'operational', table: 'operational.plan_backers', column: 'step_enc', key: 'id', ref: 'id' },
  { purpose: 'plan.backer.tweak', store: 'operational', table: 'operational.plan_backers', column: 'tweak_enc', key: 'id', ref: 'id' },
  { purpose: 'fund.request.note', store: 'operational', table: 'operational.fund_requests', column: 'note_enc', key: 'id', ref: 'id' },
  { purpose: 'fund.request.answer', store: 'operational', table: 'operational.fund_requests', column: 'answer_enc', key: 'id', ref: 'id' },
  { purpose: 'contact.note.body', store: 'operational', table: 'operational.contact_notes', column: 'body_enc', key: 'id', ref: 'id' },
  { purpose: 'contact.note.answer', store: 'operational', table: 'operational.contact_notes', column: 'answer_enc', key: 'id', ref: 'id' },
  { purpose: 'staff.alert.device', store: 'operational', table: 'operational.staff_alert_devices', column: 'sub_enc', key: 'id', ref: "encode(endpoint_hash, 'hex')" },
  { purpose: 'staff.alert.phone', store: 'operational', table: 'operational.staff_alert_phones', column: 'phone_enc', key: 'account_id', ref: 'account_id' }
] satisfies FieldColumn[]);

export interface ResealCounts {
  current: number; // already MCS2 under the active key
  stale: number; // opened, and not current: re-sealed by a run, only counted by a check
  resealed: number;
  kept: number; // not current, and the database refuses any change to it: still needs its old key
  changedMeanwhile: number; // changed by the app between the read and the write: left as the app left it
  lostForGood: number; // did not open, and a named person has recorded this very value as lost (config/field-values-lost.v0.json): it needs no key any more
  unreadable: number; // did not open (or would not fit its column's form): left untouched
  damaged: number; // of those, the ones that name a key this server holds: no other key will open them
}

export interface ResealOptions {
  /** write; without it values are only counted */
  apply?: boolean;
  /** why, and who asked (a role or initials): both go into the audit log, so no man's details in either */
  reason: string;
  by: string;
  batchSize?: number;
  /** each value that did not open: its column and the SHA-256 of what is stored, so a person can record one as lost for good. Never the value or its row */
  onUnreadable?: (purpose: FieldPurpose, sha256: string) => void;
  /** values recorded as lost; the shipped list unless a test says otherwise */
  accepted?: readonly LostValue[];
  /** tests only: runs between the read and the compare-and-swap write */
  beforeWrite?: (purpose: FieldPurpose, rowRef: string) => Promise<void>;
}
export type AllCounts = Record<FieldPurpose, ResealCounts>;

const zero = (): ResealCounts => ({ current: 0, stale: 0, resealed: 0, kept: 0, changedMeanwhile: 0, lostForGood: 0, unreadable: 0, damaged: 0 });

/** The value sealed anew: a mood is padded to its one width (L303), which an old v1 mood never was. */
function sealAgain(purpose: FieldPurpose, rowRef: string, text: string): Buffer {
  if (purpose === 'clinical.checkin.mood') return sealMood(rowRef, text.replace(/\0+$/, ''));
  return seal(purpose, rowRef, text);
}

async function resealColumn(c: FieldColumn, opts: ResealOptions, counts: ResealCounts) {
  const pool = getPool(c.store);
  const batch = opts.batchSize ?? 200;
  let after: string | null = null;
  for (;;) {
    const { rows }: { rows: { k: string; ref: string; v: Buffer }[] } = await pool.query(
      `SELECT ${c.key}::text AS k, ${c.ref}::text AS ref, ${c.column} AS v FROM ${c.table}
        WHERE ${c.column} IS NOT NULL AND ($1::text IS NULL OR ${c.key} > $1::uuid) ORDER BY ${c.key} LIMIT $2`,
      [after, batch]
    );
    if (rows.length) await noLockdown(); // read again for every page: one can begin during a run
    for (const row of rows) {
      const ref = row.ref.toLowerCase();
      if (isCurrent(c.purpose, ref, row.v)) { counts.current++; continue; }
      let fresh: Buffer;
      try {
        fresh = sealAgain(c.purpose, ref, open(c.purpose, ref, row.v));
      } catch {
        const sha = createHash('sha256').update(row.v).digest('hex'); // looked at only once it did not open: a recorded value whose key came back is moved like any other
        if ((opts.accepted ?? LOST_FOR_GOOD.values).some((a) => a.purpose === c.purpose && a.sha256.toLowerCase() === sha)) { counts.lostForGood++; continue; }
        counts.unreadable++; // never logged: not the value, not the row
        opts.onUnreadable?.(c.purpose, sha);
        if (row.v.length >= 33 && row.v.subarray(0, 4).toString('latin1') === 'MCS2' && keyIds().includes(row.v[4])) counts.damaged++;
        continue;
      }
      counts.stale++;
      if (c.neverChanges) { counts.kept++; continue; }
      if (!opts.apply) continue;
      await opts.beforeWrite?.(c.purpose, ref);
      const res = await pool.query(`UPDATE ${c.table} SET ${c.column} = $2 WHERE ${c.key} = $1::uuid AND ${c.column} = $3`, [row.k, fresh, row.v]);
      if (res.rowCount === 1) counts.resealed++;
      else counts.changedMeanwhile++;
    }
    if (rows.length < batch) return;
    after = rows[rows.length - 1].k;
  }
}

/** A refusal the tool can print: the code says which, and never holds a value. */
const refuse = (code: string) => Object.assign(new Error(code), { code });
/** If it can't tell, it throws: nothing is opened. Read here, not through security/lockdown.ts: the server start takes this file, and nothing on the help path may load that one. */
const noLockdown = async () => { if ((await getPool('operational').query(`SELECT 1 FROM operational.lockdowns WHERE ended_at IS NULL`)).rowCount) throw refuse('LOCKDOWN'); };
/** The operator's yes is for "an alert each time": where the monitor can't write one, the tool does not start. */
const canAlert = async () => {
  const ask = async () => getPool('monitor').query(`SELECT has_table_privilege('monitor.alerts', 'INSERT') AND NOT pg_is_in_recovery() AND current_setting('transaction_read_only') = 'off' AS yes`);
  const may = await ask().catch(() => null); // no address for it is an answer too
  if (may?.rows[0].yes !== true) throw refuse('NO_MONITOR');
};
/** Written directly, not through auditEvent(): that one never fails, and a run nobody can trace must not happen. */
const audit = (event: string, meta: object) => getPool('audit').query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ('system', $1, $2)`, [event, JSON.stringify(meta)]);

export async function resealAll(opts: ResealOptions): Promise<AllCounts> {
  const [reason, by] = [opts.reason, opts.by].map((t) => String(t ?? '').trim().slice(0, 200));
  if (!reason || !by) throw refuse('REASON_REQUIRED');
  if (opts.apply && !writesMcs2()) throw refuse('OLD_FORMAT_WRITER');
  const lock = await getPool('operational').connect();
  try {
    if (!(await lock.query(`SELECT pg_try_advisory_lock(hashtext('mcsa.job.field-reseal')) AS got`)).rows[0].got) throw refuse('ALREADY_RUNNING');
    await noLockdown();
    await canAlert();
    const mode = opts.apply ? 'apply' : 'count';
    await audit('field.reseal_started', { mode, reason, by });
    const counts = Object.fromEntries(COLUMNS.map((c) => [c.purpose, zero()])) as AllCounts;
    try {
      for (const c of COLUMNS) await resealColumn(c, opts, counts[c.purpose]);
    } catch (e) {
      await audit('field.reseal_stopped', { mode, counts }).catch(() => {}); // what was done stays done: say how far it came
      throw Object.assign(refuse(String((e as { code?: string }).code ?? 'FAILED')), { counts });
    }
    try { await audit('field.reseal', { mode, counts }); } catch (e) {
      throw Object.assign(refuse(String((e as { code?: string }).code ?? 'FAILED')), { counts, finished: true }); // the work is done; only its last line is not on record
    }
    return counts;
  } finally {
    await lock.query(`SELECT pg_advisory_unlock_all()`).catch(() => {}); // now, not when the server notices the closed connection
    lock.release(true); // and with the connection in any case
  }
}

/** What the counts allow. Someone may destroy a key on the strength of this, so it is one pure function with its own tests. */
export function verdict(counts: AllCounts, applied: boolean, oldRead = false): { code: 0 | 2; line: string } {
  const all = Object.values(counts), sum = (k: keyof ResealCounts) => all.reduce((n, c) => n + c[k], 0);
  const kept = sum('kept'), unreadable = sum('unreadable'), lost = sum('lostForGood'), damaged = sum('damaged'), movable = applied ? sum('changedMeanwhile') : sum('stale') - kept;
  const known = lost ? ` ${lost} recorded as lost for good: no key opens them.` : '';
  if (unreadable) return { code: 2, line: `${unreadable} did not open${damaged ? `, ${damaged} of them under a key this server holds (damaged, or a wrong key under that id)` : ''}. Find out why first: "Values that do not open" in the runbook. Do not retire a key.` };
  if (movable) return { code: 2, line: `${movable} can still be moved: run with --apply. Do not retire a key yet.` };
  const next = oldRead ? ' Next: set ALLOW_LEGACY_FIELD_FORMAT=false, so an old copy can no longer be read.' : '';
  if (kept) return { code: 2, line: `Everything that can move has moved. ${kept} can not (expert questions): the key they are under must stay in FIELD_KEYS. Running again changes nothing.${known}${next}` };
  return { code: 0, line: `Nothing is left in this database.${known}${next} Before an old key leaves the servers, read "Retired keys and backups" in docs/runbooks/field-key-rotation.md.` };
}
export { readsOldFormat };

/** Values of staff and of professionals who applied (also one not verified or declined), never a man's: these alone are opened to see whether a key is the right one. */
const SAMPLES: readonly FieldPurpose[] = ['auth.totp_secret', 'staff.alert.device', 'staff.alert.phone', 'expert.registration'];
const OLD = 0; // no key id: a value from before L942 (v1)
export interface KeyProblems {
  missing: number[]; // key ids that stored values need and this server does not hold
  wrong: number[]; // ids it holds, but the staff values under them do not open: another key was probably put under that id
  oldFormat: boolean; // values from before L942 are stored, and this server's settings can't read them
  noKey: boolean; // this server holds no key at all: nothing can be sealed or read, whatever is stored
  unchecked: number; // columns that could not be read just now: what the others show still counts
  unread: string[]; // which ones, and below which columns showed each fault: a fault is over only when those were read again (key-watch.ts)
  seenIn: { missing: string[]; wrong: string[]; oldFormat: string[] };
  badEntries: number; // wrong entries in the list of values lost for good: left out, so the check is not complete
}
/** Entries of the shipped list that are mistyped, and so left out: said by the tool and by the release. */
export const badEntries = () => LOST_FOR_GOOD.bad;
/** The list of values lost for good, as the server reads it (lost-values.ts). */
export const lostValues = (list: unknown) => readLost(list, COLUMNS.map((c) => c.purpose));
/**
 * What this server could not read, found before a man is waiting. It reads one byte of each value, and opens only a few
 * staff values per key, in memory, shown to nobody. Limit: with no staff value under a key it can't tell a wrong key.
 */
export async function keyProblems(accepted: readonly LostValue[] = LOST_FOR_GOOD.values, { budgetMs = 30_000, stop = () => false }: { budgetMs?: number; stop?: () => boolean } = {}): Promise<KeyProblems> {
  // the release kills this after 60 s and would lose what was found: past the budget no new column is asked, and each one left counts as not checked.
  // One column may still need up to 4 s to connect and 8 s for a query, twice (db.ts)
  const until = Date.now() + budgetMs;
  const unread: string[] = [], seenIn: KeyProblems['seenIn'] = { missing: [], wrong: [], oldFormat: [] }, triedIn = new Map<number, Set<string>>();
  const held = keyIds(), oldRead = readsOldFormat(), ids = new Set<number>(), tried = new Map<number, { opened: number; not: number }>();
  const readable = (i: number) => (i === OLD ? oldRead : held.includes(i));
  for (const c of COLUMNS) {
    if (Date.now() >= until || stop()) { unread.push(c.purpose); continue; }
    const id = `CASE WHEN length(${c.column}) >= 33 AND substring(${c.column} FROM 1 FOR 4) = 'MCS2'::bytea THEN get_byte(${c.column}, 4) ELSE ${OLD} END`;
    const known = accepted.filter((a) => a.purpose === c.purpose).map((a) => a.sha256.toLowerCase());
    const where = `${c.column} IS NOT NULL${known.length ? ` AND encode(sha256(${c.column}), 'hex') <> ALL ($1::text[])` : ''}`, args = known.length ? [known] : [];
    try {
      const pool = getPool(c.store); // a store with no address here counts as not checked: what the other store shows is still told
      for (const r of (await pool.query(`SELECT DISTINCT ${id} AS id FROM ${c.table} WHERE ${where}`, args)).rows) {
        ids.add(r.id);
        if (!readable(r.id)) (r.id === OLD ? seenIn.oldFormat : seenIn.missing).push(c.purpose);
      }
      if (!SAMPLES.includes(c.purpose)) continue;
      const { rows } = await pool.query(`SELECT id, ref, v FROM (SELECT ${id} AS id, ${c.ref}::text AS ref, ${c.column} AS v, row_number() OVER (PARTITION BY ${id} ORDER BY ${c.key}) AS n FROM ${c.table} WHERE ${where}) x WHERE n <= 5`, args);
      for (const r of rows) {
        if (!readable(r.id)) continue; // told as missing, or as the old form
        const k = r.id === OLD ? 1 : r.id, t = tried.get(k) ?? { opened: 0, not: 0 }; // old values are under key 1: one key, one count
        if (wouldOpen(c.purpose, r.ref.toLowerCase(), r.v)) t.opened++; else { t.not++; triedIn.set(k, (triedIn.get(k) ?? new Set()).add(c.purpose)); }
        tried.set(k, t);
      }
    } catch { unread.push(c.purpose); }
  }
  const sorted = (l: number[]) => l.sort((a, b) => a - b);
  // one damaged value among good ones is not a wrong key; as many that fail as open is one to look at
  const wrong = sorted([...tried].filter(([, t]) => t.not >= t.opened).map(([i]) => i));
  seenIn.wrong = [...new Set(wrong.flatMap((i) => [...(triedIn.get(i) ?? [])]))];
  return {
    missing: sorted([...ids].filter((i) => i !== OLD && !held.includes(i))),
    wrong,
    oldFormat: ids.has(OLD) && !oldRead,
    unchecked: unread.length, unread, seenIn, badEntries: LOST_FOR_GOOD.bad, noKey: !held.length
  };
}
