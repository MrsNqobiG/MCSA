import { getPool } from './db';
import { isCurrent, open, seal, type FieldPurpose } from './crypto';
import { sealMood } from './mood-cipher';
import { auditEvent } from './audit';

/**
 * Key rotation, part B: the re-seal tool (run by tools/rekey-fields.mjs, never by the app). Every stored field value that
 * is not already MCS2 under the active key (a v1 value from before part A, or one sealed under an older key) is opened and
 * sealed anew, bound to its own column and row, under the active key. Once a run leaves no stale value, legacy reading
 * can be turned off (ALLOW_LEGACY_FIELD_FORMAT=false) and an old key taken out of FIELD_KEYS.
 *  - Each write is a compare-and-swap on the value that was read: a value the app changed meanwhile is left as the app
 *    left it (counted, never overwritten with older words).
 *  - A value that does not open is left untouched and counted. Its content, row and account are never logged.
 *  - One audit entry per run, counts only (no ids, no text). A check (--check) writes nothing, not even that entry.
 *  - Two columns can't be re-sealed: the database refuses any change to the words of an asked question, or to an answered
 *    one (0053, on purpose). They are opened and counted as `kept`, never written, so an old key they need is never
 *    reported as ready to retire. Letting a re-seal through is a change to that rule, for the operator to decide.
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
  unreadable: number; // did not open (or would not fit its column's form): left untouched
}

export interface ResealOptions {
  check?: boolean;
  batchSize?: number;
  /** tests only: runs between the read and the compare-and-swap write */
  beforeWrite?: (purpose: FieldPurpose, rowRef: string) => Promise<void>;
}

const zero = (): ResealCounts => ({ current: 0, stale: 0, resealed: 0, kept: 0, changedMeanwhile: 0, unreadable: 0 });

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
    for (const row of rows) {
      const ref = row.ref.toLowerCase();
      if (isCurrent(c.purpose, ref, row.v)) { counts.current++; continue; }
      let fresh: Buffer;
      try {
        fresh = sealAgain(c.purpose, ref, open(c.purpose, ref, row.v));
      } catch {
        counts.unreadable++; // never logged: not the value, not the row
        continue;
      }
      counts.stale++;
      if (c.neverChanges) { counts.kept++; continue; }
      if (opts.check) continue;
      await opts.beforeWrite?.(c.purpose, ref);
      const res = await pool.query(`UPDATE ${c.table} SET ${c.column} = $2 WHERE ${c.key} = $1::uuid AND ${c.column} = $3`, [row.k, fresh, row.v]);
      if (res.rowCount === 1) counts.resealed++;
      else counts.changedMeanwhile++;
    }
    if (rows.length < batch) return;
    after = rows[rows.length - 1].k;
  }
}

export async function resealAll(opts: ResealOptions = {}): Promise<Record<FieldPurpose, ResealCounts>> {
  const counts = {} as Record<FieldPurpose, ResealCounts>;
  for (const c of COLUMNS) {
    counts[c.purpose] = zero();
    await resealColumn(c, opts, counts[c.purpose]);
  }
  if (!opts.check) await auditEvent('system', 'field.reseal', { counts });
  return counts;
}
