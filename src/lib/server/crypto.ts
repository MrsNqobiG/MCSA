import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';
import { env, parseFieldKeys } from './env';
import { recordFailOpen } from './metrics';
import { AsyncLocalStorage } from 'node:async_hooks';
import lostList from '../../../config/field-values-lost.v0.json';
import { readLost } from './lost-values';

/**
 * Field-level AES-256-GCM for the clinical store (Data-Lifecycle t4/t6). Keys live only in the environment
 * (separate from DB credentials) and never reach the database.
 * Never roll your own crypto — this is Node's built-in AES-GCM and HKDF, standard layout.
 *
 * Current format, MCS2 (security brief WP-3, data self-defence D1), permanent once rows exist:
 *   "MCS2"(4) || keyId(1) || iv(12) || tag(16) || ct
 *   key  = HKDF-SHA256(ikm = FIELD_KEYS[keyId], salt = "mcsa-field-v2", info = purpose), 32 bytes
 *   AAD  = "mcsa:v2:" + purpose + ":" + rowRef (UTF-8)
 * One purpose names one column and is never shared, so the purpose binds the table too:
 *   crisis.ticket.content  clinical tickets, content
 *   clinical.checkin.mood  clinical check-ins, mood
 *   expert.registration    expert profiles, registration number (rowRef: the account id)
 *   auth.totp_secret       accounts, TOTP secret (rowRef: the account id)
 *   grootman.goal.*, plan.backer.*, fund.request.*, contact.note.*   the encrypted words of those tables (rowRef: the row id)
 *   staff.alert.device     a staff phone's push subscription (rowRef: its endpoint hash in hex: adding the same phone again
 *                          keeps the row but replaces the value in one statement, so the row id isn't known when sealing)
 *   staff.alert.phone      a staff mobile number (rowRef: the account id)
 *   auth.mfa_pending       the short-lived MFA tokens, not stored. rowRef: which of the two half-states it is (sign-in or enrolment),
 *                          so one is never taken for the other. The account id sits inside the sealed token
 * A new purpose is a code change here and a new test, never a value from a caller. It must also be kept out of the
 * v1 fallback in open(): v1 has no binding, so an old value could otherwise be copied into the new column (#44).
 *
 * Legacy format, v1: iv(12) || tag(16) || ct under CLINICAL_FIELD_KEY, with no binding to row or purpose.
 * open() still reads it unless ALLOW_LEGACY_FIELD_FORMAT=false (WP-5 turns it off once no v1 row is left).
 * Until then, whoever can write to the database can swap a v1 value in from another row.
 */
export const FIELD_PURPOSES = Object.freeze([
  'crisis.ticket.content',
  'care.message.content', // #44: a care-thread message body, sealed to its message id
  'expert.question.content', // Ask an expert: his question, sealed to its row id
  'expert.answer.content', // ... and the answer
  'clinical.checkin.mood',
  'expert.registration',
  'grootman.goal.title',
  'grootman.goal.step',
  'grootman.goal.tweak',
  'plan.backer.title',
  'plan.backer.step',
  'plan.backer.tweak',
  'fund.request.note',
  'fund.request.answer',
  'contact.note.body',
  'contact.note.answer',
  'staff.alert.device',
  'staff.alert.phone',
  'auth.totp_secret',
  'auth.mfa_pending'
] as const);
export type FieldPurpose = (typeof FIELD_PURPOSES)[number];
/**
 * Purposes no legitimate v1 value can reach, so open() never tries the unbound v1 reader for them (#44): columns born after
 * v2, and the MFA half-sign-in token (a cookie the holder controls, living ten minutes, so a v1 one is refused and no other
 * column's v1 value can be offered in its place). The other columns are NOT here: v1 rows exist until the re-seal tool runs.
 */
const V2_ONLY: ReadonlySet<FieldPurpose> = new Set<FieldPurpose>(['care.message.content', 'expert.question.content', 'expert.answer.content', 'auth.mfa_pending']);

const MAGIC = Buffer.from('MCS2', 'latin1');
const IV_BYTES = 12;
const TAG_BYTES = 16;
const V2_BODY = MAGIC.length + 1 + IV_BYTES; // where the tag starts

function keyRing(): { active: number; keys: Map<number, Buffer> } {
  const e = env();
  if (e.FIELD_KEYS) return { active: Number(e.FIELD_ACTIVE_KEY_ID), keys: parseFieldKeys(e.FIELD_KEYS) };
  return { active: 1, keys: new Map(e.CLINICAL_FIELD_KEY ? [[1, Buffer.from(e.CLINICAL_FIELD_KEY, 'hex')]] : []) };
}

/** The key ids this server can read under. */
export const keyIds = (): number[] => [...keyRing().keys.keys()];
/** Can values from before L942 (v1) be read here at all? */
export const readsOldFormat = (): boolean => env().ALLOW_LEGACY_FIELD_FORMAT !== 'false' && !!env().CLINICAL_FIELD_KEY;

/**
 * L942: a version from before it can't read MCS2 in the older columns, so a release that writes it can't be rolled back. So the
 * new form is written only when the settings say so: the first release only learns to read it, and going back stays safe.
 */
export const writesMcs2 = (): boolean => env().FIELD_WRITE_FORMAT === 'mcs2';

function checkBinding(purpose: FieldPurpose, rowRef: string) {
  if (!FIELD_PURPOSES.includes(purpose)) throw new Error('unknown field purpose');
  if (typeof rowRef !== 'string' || !rowRef) throw new Error('row reference required');
}

const subkey = (master: Buffer, purpose: FieldPurpose) => Buffer.from(hkdfSync('sha256', master, 'mcsa-field-v2', purpose, 32));
const associatedData = (purpose: FieldPurpose, rowRef: string) => Buffer.from(`mcsa:v2:${purpose}:${rowRef}`, 'utf8');

export function seal(purpose: FieldPurpose, rowRef: string, plaintext: string): Buffer {
  checkBinding(purpose, rowRef);
  if (!writesMcs2() && !V2_ONLY.has(purpose)) return encryptField(plaintext);
  const { active, keys } = keyRing();
  const master = keys.get(active);
  if (!master) throw new Error('no field key configured');
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', subkey(master, purpose), iv);
  cipher.setAAD(associatedData(purpose, rowRef));
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return Buffer.concat([MAGIC, Buffer.from([active]), iv, cipher.getAuthTag(), ct]);
}

/** A sign-in token lives ten minutes, so only the key in use now may open one: an old key kept for stored words can't make a token. */
const ACTIVE_ONLY: FieldPurpose = 'auth.mfa_pending';

function openV2(purpose: FieldPurpose, rowRef: string, blob: Buffer): string | null {
  if (blob.length < V2_BODY + TAG_BYTES || !blob.subarray(0, MAGIC.length).equals(MAGIC)) return null;
  const { active, keys } = keyRing(), id = blob[MAGIC.length];
  if (purpose === ACTIVE_ONLY && id !== active) return null;
  const master = keys.get(id);
  if (!master) return null;
  try {
    const decipher = createDecipheriv('aes-256-gcm', subkey(master, purpose), blob.subarray(MAGIC.length + 1, V2_BODY), { authTagLength: TAG_BYTES }); // L367 (semgrep gcm-no-tag-length): Node refuses any other tag length itself
    decipher.setAAD(associatedData(purpose, rowRef));
    decipher.setAuthTag(blob.subarray(V2_BODY, V2_BODY + TAG_BYTES));
    return Buffer.concat([decipher.update(blob.subarray(V2_BODY + TAG_BYTES)), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/**
 * The re-seal tool (field-reseal.ts): true only for a value that is MCS2 under the active key AND opens here, bound to this
 * purpose and row. Anything else (v1, an older key, a value that does not open) is for the tool to look at.
 */
export function isCurrent(purpose: FieldPurpose, rowRef: string, blob: Buffer): boolean {
  checkBinding(purpose, rowRef);
  return Buffer.isBuffer(blob) && blob[MAGIC.length] === keyRing().active && openV2(purpose, rowRef, blob) !== null;
}

/** Tries MCS2, then v1 (a v1 value can start with "MCS2" by chance; GCM makes a wrong parse fail safely). */
export function open(purpose: FieldPurpose, rowRef: string, blob: Buffer): string {
  checkBinding(purpose, rowRef);
  if (!Buffer.isBuffer(blob)) throw new NotReadable();
  const v2 = openV2(purpose, rowRef, blob);
  if (v2 !== null) return v2;
  if (env().ALLOW_LEGACY_FIELD_FORMAT !== 'false' && !V2_ONLY.has(purpose)) {
    try {
      return decryptField(blob);
    } catch {
      // falls through to the one failure below, which names no text, row or key
    }
  }
  throw new NotReadable();
}

/** Says nothing about the value: not its text, its row or its key. */
export class NotReadable extends Error {
  constructor() { super('field could not be opened'); }
}
export const NOT_READABLE = '(This could not be opened. The fault is on our side.)'; // ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ (it stands in the care thread too)
/** Read here and not where the keys are checked: a page that opens one of these must know it too. `auth.mfa_pending` is never stored. */
export const LOST_FOR_GOOD = readLost((lostList as { values?: unknown } | null)?.values, FIELD_PURPOSES.filter((p) => p !== 'auth.mfa_pending'));
const isLostForGood = (purpose: FieldPurpose, blob: Buffer) => Buffer.isBuffer(blob)
  && LOST_FOR_GOOD.values.some((l) => l.purpose === purpose && l.sha256.toLowerCase() === createHash('sha256').update(blob).digest('hex'));
/** What did not open while his own file was made: counted where it happens, because a man may have written our own line himself. */
export type NotOpened = { now: number; forGood: number };
const tally = new AsyncLocalStorage<NotOpened>();
export async function countNotOpened<T>(work: () => Promise<T>): Promise<[T, NotOpened]> {
  const n = { now: 0, forGood: 0 };
  return [await tally.run(n, work), n];
}
/** Wherever stored words are shown: one value that does not open never hides the rest. Counted, so the monitor shows it. */
export const openOrSay = (purpose: FieldPurpose, rowRef: string, blob: Buffer): string => openOrLost(purpose, rowRef, blob).text;
/** The same, where our line must never be taken for his words: to match, to quote, to act on. */
export function openOrLost(purpose: FieldPurpose, rowRef: string, blob: Buffer): { text: string; lost: boolean; forGood: boolean } {
  try { return { text: open(purpose, rowRef, blob), lost: false, forGood: false }; } catch {
    const gone = isLostForGood(purpose, blob), n = tally.getStore();
    if (n) n[gone ? 'forGood' : 'now']++;
    if (!gone) recordFailOpen('field_unreadable'); // recorded by a person already: no news
    return { text: NOT_READABLE, lost: true, forGood: gone };
  }
}
/** Can this server store words at all? Without a key a page must not ask for what it can't keep. */
export const canSeal = (): boolean => keyIds().length > 0;
/** Will it open? Never gives the text. A "no" is counted for the monitor. */
export function canOpen(purpose: FieldPurpose, rowRef: string, blob: Buffer): boolean {
  const yes = wouldOpen(purpose, rowRef, blob);
  if (!yes && !isLostForGood(purpose, blob)) recordFailOpen('field_unreadable');
  return yes;
}
/** The same, not counted: for a page that asks at every view about a value nobody is using now. */
export function wouldOpen(purpose: FieldPurpose, rowRef: string, blob: Buffer): boolean {
  try { open(purpose, rowRef, blob); return true; } catch { return false; }
}
/** The same page, the same way: has a named person written down that no key opens this one? */
export const goneForGood = (purpose: FieldPurpose, rowRef: string, blob: Buffer): boolean => isLostForGood(purpose, blob) && !wouldOpen(purpose, rowRef, blob);
/** Before a person answers, agrees to or pays out on somebody's words: they must be words he could read. Throws NotReadable, counted. */
export function mustOpen(purpose: FieldPurpose, rowRef: string, blob: Buffer): void {
  if (!canOpen(purpose, rowRef, blob)) throw new NotReadable();
}
export const NOT_READ = 'These words cannot be opened. The fault is on our side, and it is recorded. Nothing was changed.'; // ⟦COPY-UNREVIEWED⟧

function key(): Buffer {
  const k = env().CLINICAL_FIELD_KEY;
  if (!k) throw new Error('CLINICAL_FIELD_KEY not configured');
  return Buffer.from(k, 'hex');
}

/** @deprecated v1 format, not bound to a row or purpose. Only seal() uses it, while FIELD_WRITE_FORMAT is v1. */
export function encryptField(plaintext: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]);
}

/**
 * @deprecated v1 format. Only open() uses it, for values from before L942.
 * authTagLength: every real v1 value has a 16-byte tag, but GCM alone takes one cut to 4 bytes (Node before 26), so a stored
 * value somebody shortened must be refused. This is the one change to the v1 code; it changes no stored value.
 */
export function decryptField(blob: Buffer): string {
  const iv = blob.subarray(0, 12);
  const tag = blob.subarray(12, 28);
  const ct = blob.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', key(), iv, { authTagLength: TAG_BYTES });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
}
