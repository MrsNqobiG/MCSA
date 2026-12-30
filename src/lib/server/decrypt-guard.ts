import monitorCfg from '../../../config/monitor.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { log } from './log';
import { recordFailOpen } from './metrics';
import { staffRef } from './security/ref';
import { activeLockdown, lockdownByRule } from './security/lockdown';
export { staffRef };

/**
 * L352 — AD-18 "Decryption monitor" and the hold behind it (Data Self-Defence D6, first step: the hold, not yet the
 * key-service lockdown). "One field at a time is care. Many at once is something else."
 *
 * Before a staff member reads a help request's words (expert/+page.server.ts, the only staff decryption of a man's
 * clinical content), beforeDecrypt() counts that account's reads in the window. Past the rate, that read is refused
 * and the account is HELD; every later read is refused until a different admin releases it with a typed reason.
 * Fixed rules act; nothing learned decides. The hold stops reading only: claiming and answering a ticket still work,
 * and nothing on the man's help path calls this module.
 *
 * Review fixes (10 Nov):
 *  - A granted read is LOGGED HERE (the clinical.decrypt audit entry) before the answer is given, one decision at a
 *    time per account in this process; so ten reads fired at once cannot all see the same count. The count is the
 *    larger of the audit log's and this process's own (which covers entries still queued in an audit outage).
 *    Limit: with several app instances, two instances can each grant one read at the edge; the log is the shared count.
 *  - A blind guard (a store down) lets a help request's read go ahead, logged, and is COUNTED as a fail-open so the
 *    monitor's background-failures detector and a person see it. An expert's read is care for a man waiting (§2).
 *    L365: a known hold still refuses, this process's own count still holds past the rate, break-glass stays once per
 *    ticket, and a registration number (not the care path) waits until the guard can count.
 *  - Once a hold is known, the answer is "held" whatever happens to the audit write.
 *  - The staff reference is keyed (HMAC with the server's session secret), so the audit log alone cannot link it.
 *
 * The rate is OPEN for the auditor (AD-18). Until it is set, the build uses the monitor's existing per-actor ceiling
 * (config/monitor.v0.json, decrypt_volume.hardCeilingPerActor, per windowSeconds), so there is one number, not two.
 * M21 (23 Dec): on the messages page only (read.thread), reading again the thread of a request he HOLDS is one
 * conversation, not more men's data: it is logged with its reason and marked `again`, but does not count towards his
 * hold. The first read in each window counts; different requests each count; a hold refuses re-reads too. In a
 * lockdown (operator, 23 Dec: "for that one conversation only") he keeps reading a conversation he already held when it
 * began, each read logged as break-glass; anything claimed later stays once per request. For the auditor to confirm, with the rate.
 * L362: a verifier's reveal of one expert's registration number goes through this guard too (kind 'registration').
 */
const dv = (monitorCfg as unknown as { detectors: { decrypt_volume: { hardCeilingPerActor: number; hardCeiling: number; windowSeconds: number } } }).detectors.decrypt_volume;

/** L942: he may read, but no word of it opens. With nothing shown it counts for nothing: not his limit, not his one read in a lockdown.
 * Where the team's own replies to him open and are shown instead, that is counted, logged and marked in a lockdown like any other read.
 * `once`: a lockdown allows him this conversation one time only, so what else is in it stays closed until that one real read. */
export const LOST = { ok: false, held: false, lockdown: false, lost: true, once: false } as const;
export type Decision = { ok: true; breakGlass?: boolean } | { ok: false; held: true; lockdown?: false } | { ok: false; held: false; lockdown: true }
  | { ok: false; held: false; lockdown: false; unavailable: true; paused?: boolean } | (Omit<typeof LOST, 'once'> & { once: boolean }); // L365: a registration read while the guard is blind
// L362: two kinds of staff field read share one guard and one rate: a help request's words (clinical), and an expert's
// registration number (operational, read by a verifier). Both are personal information decrypted for a person.
// 'question' (Ask an expert): not the crisis path, so like a registration number it waits in a lockdown or when nothing can be counted.
// Its count is its own: too many questions pauses questions, never help requests, and never holds the account (F59).
type ReadKind = 'help_request' | 'registration' | 'question';
type Read = { kind?: ReadKind; ticketId?: string; subject?: string; reason?: string; claimed?: boolean; thread?: boolean; claimedSince?: Date | null; opens?: () => boolean; replies?: () => number };
const EVENT: Record<ReadKind, string> = { help_request: 'clinical.decrypt', registration: 'registration.decrypt', question: 'question.decrypt' };
/** None of his words opened, but the team's own replies to him did and were shown: a read like any other (operator, 27 Dec: only the key tool may pass the limit), under its own name. */
const REPLIES_READ = 'clinical.replies_read';
const FIELD_READS = `event_type IN ('clinical.decrypt', '${REPLIES_READ}', 'registration.decrypt')`; // what counts towards a hold

export function decryptRate(): { perWindow: number; windowSeconds: number; setBy: 'pending-auditor' } {
  return { perWindow: dv.hardCeilingPerActor, windowSeconds: dv.windowSeconds, setBy: 'pending-auditor' };
}

type Staff = { accountId: string; role: string };

// this process's own record of reads it granted, per account (timestamps, ms), and a per-account queue
const granted = new Map<string, number[]>();
// L368 review: help requests this process let staff read (ticket -> last time), for the all-staff rule while blind: distinct
// help requests, as the audit-log rule counts them. A read with no ticket counts on its own.
const readTickets = new Map<string, number>();
function noteTicket(read: Read, now: number): void {
  if ((read.kind ?? 'help_request') !== 'help_request') return;
  readTickets.set(read.ticketId?.toLowerCase() ?? `none:${now}:${Math.random()}`, now);
}
/** What this read will show, asked only once it is allowed: his words, only our replies to him, or nothing at all */
type Shows = 'words' | 'replies' | 'nothing';
const shows = (read: Read, once = false): Shows => (read.opens?.() !== false ? 'words' : !once && (read.replies?.() ?? 0) > 0 ? 'replies' : 'nothing');
// M21: when this process last COUNTED a read of a request by an account (account|ticket)
const countedReads = new Map<string, number>();
const readKey = (key: string, read: Read, what: Shows = 'words') => `${key}|${read.ticketId?.toLowerCase()}|${what}`;
/** Is this the next read of a conversation already counted since `floor`? This process's own record. */
const conversation = (read: Read) => read.thread === true && read.claimed === true && Boolean(read.ticketId) && (read.kind ?? 'help_request') === 'help_request';
const readAgain = (key: string, read: Read, floor: number, what: Shows = 'words') => conversation(read) && (countedReads.get(readKey(key, read, what)) ?? 0) > floor;
function noteCounted(key: string, read: Read, now: number, floor: number, what: Shows): void {
  for (const [k, at] of countedReads) if (at <= floor) countedReads.delete(k);
  if (read.ticketId) countedReads.set(readKey(key, read, what), now);
}
const queue = new Map<string, Promise<unknown>>();
const lastRefusalLogged = new Map<string, number>();
// L365: break-glass reads this process granted (lockdown|account|ticket), so "once per ticket" holds in an audit outage
const glassGranted = new Set<string>();
// L365 review: accounts this process has seen held, so a hold is still honoured while the operational store is down
const knownHeld = new Set<string>();
let auditFailsForTests = false;
let opFailsForTests = false;
function auditDb() {
  if (auditFailsForTests) throw new Error('audit store unavailable (test switch)');
  return getPool('audit');
}

function serial<T>(key: string, f: () => Promise<T>): Promise<T> {
  const prev = queue.get(key) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(f);
  queue.set(key, next);
  next.finally(() => { if (queue.get(key) === next) queue.delete(key); }).catch(() => {});
  return next;
}

/**
 * Ask before every staff read of a man's help-request words. { ok: true } means go ahead: the read is already in the
 * audit log (clinical.decrypt, with the ticket and the typed reason), so the caller decrypts and logs nothing more.
 */
export function beforeDecrypt(staff: Staff, read: Read = {}): Promise<Decision> {
  return serial(staff.accountId.toLowerCase(), () => decide(staff, read));
}

async function decide(staff: Staff, read: Read): Promise<Decision> {
  const key = staff.accountId.toLowerCase();
  const { perWindow, windowSeconds } = decryptRate();
  const care = (read.kind ?? 'help_request') === 'help_request';
  let held = false;
  let since: Date | null = null;
  let fromLog = 0;
  let lockdownId: string | null = null;
  let lockedAt = 0, once = false;
  // L365 (security review F1): the hold and the lockdown live in the OPERATIONAL store and are read first, on their own.
  // A known hold refuses whatever happens to the audit store; before, one try around every query meant an audit outage
  // skipped the hold, the overall rule and the break-glass limit all at once.
  try {
    if (opFailsForTests) throw new Error('operational store unavailable (test switch)');
    const locked = await activeLockdown();
    lockdownId = locked?.id ?? null;
    lockedAt = locked ? Date.parse(locked.startedAt) : 0;
    const h = (await getPool('operational').query(
      `SELECT bool_or(released_at IS NULL) AS open, max(released_at) AS since FROM operational.staff_holds WHERE account_id = $1`, [staff.accountId])).rows[0];
    held = h?.open === true;
    since = (h?.since as Date | null) ?? null;
  } catch {
    return blind(staff, read, care, key); // the operational store is down: nothing is known
  }
  if (held) return refuseHeld(staff, key);
  knownHeld.delete(key); // released since: the operational store says so
  let auditBlind = false;
  let again = false, sameReplies = false; // his words, or the replies to him, counted in this window already
  try {
    // S5: past the overall ceiling (all staff together) the fixed rule starts a lockdown. Reads before the last lockdown
    // ENDED never count again (review fix: otherwise two admins unlock and the very next read locks it again).
    if (!lockdownId) {
      const lastEnd = (await getPool('operational').query(`SELECT max(ended_at) AS e FROM operational.lockdowns`)).rows[0]?.e as Date | null;
      const overall = (await auditDb().query(
        // help-request reads only (L362 review): a verifier clearing the queue must never lock experts out of crisis reads.
        // Registration reads still count in the per-account hold and on the monitor.
        // L368 (review F2): DISTINCT help requests read, not reads: an expert reading his own claimed ticket again is
        // not more data leaving. An entry with no ticket counts on its own.
        `SELECT count(DISTINCT coalesce(meta->>'ticketId', id::text))::int n FROM audit.log WHERE event_type IN ('clinical.decrypt', '${REPLIES_READ}')
            AND at > greatest(now() - make_interval(secs => $1), coalesce($2::timestamptz, '-infinity'::timestamptz))`, [windowSeconds, lastEnd])).rows[0].n as number;
      if (await lockdownByRule(overall, overallCeiling ?? dv.hardCeiling)) { const l = await activeLockdown(); lockdownId = l?.id ?? null; lockedAt = l ? Date.parse(l.startedAt) : 0; }
    }
  } catch {
    auditBlind = true;
  }
  // Break-glass (DSD D6: "except break-glass for the help and care path"; "never ... a lockdown that blocks a claimed
  // crisis ticket"): during a lockdown, an expert may still read the words of a ticket HE HAS CLAIMED, once per ticket,
  // logged as break-glass. Any other read, or a second read of the same ticket, is refused until two admins unlock
  // (except the conversation he already held when it began, M21).
  if (lockdownId) {
    // break-glass is for the care path only: a registration number is never read during a lockdown (L362)
    if (!care || !read.claimed || !read.ticketId) return { ok: false, held: false, lockdown: true };
    const already = conversation(read) && read.claimedSince instanceof Date && read.claimedSince.getTime() < lockedAt;
    once = !already;
    // L365: this process's own record first, so "once per ticket" holds while the audit store is down
    if (!already && glassGranted.has(glassKey(lockdownId, key, read.ticketId))) return { ok: false, held: false, lockdown: true };
    if (!already && !auditBlind) {
      try {
        const used = ((await auditDb().query(
          `SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'clinical.decrypt' AND meta->>'breakGlass' = 'true'
              AND meta->>'lockdownId' = $2 AND meta->>'ticketId' = $3`, [staff.accountId, lockdownId, read.ticketId.toLowerCase()])).rows[0].n as number) > 0;
        if (used) return { ok: false, held: false, lockdown: true };
      } catch {
        auditBlind = true;
      }
    }
  }
  if (!auditBlind && read.kind !== 'question') {
    try {
      const row = (await auditDb().query(
        `SELECT count(*)::int n, coalesce(bool_or(event_type = 'clinical.decrypt' AND meta->>'ticketId' = $4), false) AS seen,
                coalesce(bool_or(event_type = '${REPLIES_READ}' AND meta->>'ticketId' = $4), false) AS replies FROM audit.log WHERE actor = $1 AND ${FIELD_READS}
            AND at > greatest(now() - make_interval(secs => $2), coalesce($3::timestamptz, '-infinity'::timestamptz)) AND meta->>'again' IS DISTINCT FROM 'true'`,
        [staff.accountId, windowSeconds, since, read.ticketId?.toLowerCase() ?? null])).rows[0];
      fromLog = row.n as number;
      again = conversation(read) && row.seen === true; sameReplies = conversation(read) && row.replies === true;
    } catch {
      auditBlind = true;
    }
  }
  if (auditBlind && care && !lockdownId) {
    // L365 review: the all-staff rule from this process's own grants, so several accounts each under the rate are
    // still caught while the audit store is down (best effort: the lockdown is written to the operational store)
    const floor = Date.now() - windowSeconds * 1000;
    let total = 0;
    for (const [t, at] of readTickets) { if (at > floor) total++; else readTickets.delete(t); }
    try { if (await lockdownByRule(total, overallCeiling ?? dv.hardCeiling)) lockdownId = (await activeLockdown())?.id ?? null; } catch { /* counted below */ }
    if (lockdownId && (!read.claimed || !read.ticketId)) { countBlind(); return { ok: false, held: false, lockdown: true }; }
  }
  if (auditBlind) {
    countBlind();
    // L365: a registration number is not the care path; with the guard blind it waits. A help request's words go ahead
    // (CLAUDE.md §2), but this process's own count below still holds the account past the rate.
    if (!care) return { ok: false, held: false, lockdown: false, unavailable: true };
  }
  if (read.kind === 'question') return decideQuestion(staff, read, key, perWindow, windowSeconds);
  const now = Date.now();
  const floorSince = Math.max(now - windowSeconds * 1000, since ? since.getTime() : 0);
  const mine = (granted.get(key) ?? []).filter((t) => t > floorSince);
  const n = Math.max(fromLog, mine.length);
  again = again || readAgain(key, read, floorSince);
  sameReplies = sameReplies || readAgain(key, read, floorSince, 'replies');
  const what = again || sameReplies || n + 1 <= perWindow ? shows(read, once) : null; // the first decryption, and only after every refusal above
  if (what === 'nothing') return lost(staff, read, once, lockdownId);
  if (what === 'replies') again = again || sameReplies; // the first time his own words open counts anew
  if (what && (again || n + 1 <= perWindow)) {
    if (!again) { mine.push(now); noteCounted(key, read, now, now - windowSeconds * 1000, what); }
    granted.set(key, mine);
    noteTicket(read, now);
    if (lockdownId && read.ticketId && what === 'words') {
      for (const k of glassGranted) if (!k.startsWith(lockdownId + '|')) glassGranted.delete(k); // only the current lockdown's reads matter
      glassGranted.add(glassKey(lockdownId, key, read.ticketId));
    }
    await logRead(staff, read, what, lockdownId, again); // logged before the answer, so the next decision for this account counts it
    if (lockdownId) {
      await auditEvent(staff.accountId, 'lockdown.break_glass', { lockdownId, role: staff.role });
      return what === 'replies' ? { ...LOST } : { ok: true, breakGlass: true };
    }
    return what === 'replies' ? { ...LOST } : { ok: true };
  }
  granted.set(key, mine);
  knownHeld.add(key);
  try {
    const ins = await getPool('operational').query(
      `INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', $2) ON CONFLICT DO NOTHING RETURNING id`,
      [staff.accountId, n]);
    if (ins.rowCount) {
      await auditEvent(staff.accountId, 'decrypt.held', { reads: n, perWindow, windowSeconds, role: staff.role });
      log.warn('decrypt_held', { count: 1 });
    }
  } catch {
    countBlind();
  }
  return { ok: false, held: true }; // past the rate: refused even if the hold could not be written
}

// this process's own record of the questions each professional opened (account -> question id -> last time)
const openedQuestions = new Map<string, Map<string, number>>();
/**
 * Ask an expert (F59). The same number as help requests for now, counted apart and by DIFFERENT questions, so reading one
 * again never adds up ⟦for the auditor, with the rate⟧. Past it, new questions wait until earlier ones leave the window:
 * no hold, and help-request reads are not touched. An everyday feature must never close the crisis path.
 */
async function decideQuestion(staff: Staff, read: Read, key: string, perWindow: number, windowSeconds: number): Promise<Decision> {
  const id = read.subject?.toLowerCase() ?? '', now = Date.now();
  const seen = new Map([...(openedQuestions.get(key) ?? [])].filter(([, at]) => at > now - windowSeconds * 1000));
  const ids = new Set(seen.keys());
  try {
    for (const r of (await auditDb().query(
      `SELECT DISTINCT meta->>'questionId' AS id FROM audit.log WHERE actor = $1 AND event_type = 'question.decrypt' AND at > now() - make_interval(secs => $2)`,
      [staff.accountId, windowSeconds])).rows) ids.add(r.id);
  } catch {
    countBlind();
    return { ok: false, held: false, lockdown: false, unavailable: true };
  }
  if (!ids.has(id) && ids.size >= perWindow) {
    if (now - (lastRefusalLogged.get(`q|${key}`) ?? 0) > 60_000) {
      lastRefusalLogged.set(`q|${key}`, now);
      await auditEvent(staff.accountId, 'question.paused', { questions: ids.size, perWindow, windowSeconds, role: staff.role });
      log.warn('question_opens_paused', { count: 1 });
    }
    return { ok: false, held: false, lockdown: false, unavailable: true, paused: true };
  }
  if (read.opens?.() === false) return lost(staff, read);
  seen.set(id, now);
  openedQuestions.set(key, seen);
  await logRead(staff, read, 'words');
  return { ok: true };
}

/** Has this professional opened this question? Asked before his answer is kept, of the record, so nothing is decrypted for it. */
export async function hasOpened(accountId: string, questionId: string): Promise<boolean> {
  const id = questionId.toLowerCase();
  if (openedQuestions.get(accountId.toLowerCase())?.has(id)) return true;
  return ((await auditDb().query(`SELECT 1 FROM audit.log WHERE actor = $1 AND event_type = 'question.decrypt' AND meta->>'questionId' = $2 LIMIT 1`, [accountId, id])).rowCount ?? 0) > 0;
}

const glassKey = (lockdownId: string, key: string, ticketId: string) => `${lockdownId}|${key}|${ticketId.toLowerCase()}`;

function countBlind(): void {
  log.error('decrypt_guard_unavailable', { count: 1 });
  recordFailOpen('decrypt_guard_unavailable');
}

/** Nothing could be read (the operational store is down). A help request's words go ahead, logged and counted (§2); a registration number waits. */
async function blind(staff: Staff, read: Read, care: boolean, key: string): Promise<Decision> {
  countBlind();
  if (!care) return { ok: false, held: false, lockdown: false, unavailable: true };
  if (knownHeld.has(key)) return { ok: false, held: true };
  // L365 review: this process's own count still applies; past it the read is refused (the hold cannot be written now)
  const { perWindow, windowSeconds } = decryptRate();
  const now = Date.now();
  const mine = (granted.get(key) ?? []).filter((t) => t > now - windowSeconds * 1000);
  const floor = now - windowSeconds * 1000, room = mine.length + 1 <= perWindow, words = readAgain(key, read, floor), sameReplies = readAgain(key, read, floor, 'replies');
  const what = words || sameReplies || room ? shows(read) : null;
  if (what === 'nothing') return lost(staff, read);
  const again = words || (what === 'replies' && sameReplies);
  if (!what || (!again && !room)) { granted.set(key, mine); return { ok: false, held: true }; }
  if (!again) { mine.push(now); noteCounted(key, read, now, floor, what); }
  granted.set(key, mine);
  noteTicket(read, now);
  await logRead(staff, read, what, null, again);
  return what === 'replies' ? { ...LOST } : { ok: true };
}

async function refuseHeld(staff: Staff, key: string): Promise<Decision> {
  knownHeld.add(key);
  // logged at most once a minute per account, so refused retries do not flood the log
  const t = Date.now();
  if (t - (lastRefusalLogged.get(key) ?? 0) > 60_000) { lastRefusalLogged.set(key, t); await auditEvent(staff.accountId, 'decrypt.refused_held', { role: staff.role }); }
  return { ok: false, held: true };
}

/** Nothing was shown. On record under its own name (clinical.not_opened, ...), which no count takes for a read; the person's own list says it could not be read (access-log.ts). */
export async function lost(staff: Staff, read: Read, once = false, lockdownId: string | null = null): Promise<Exclude<Decision, { ok: true }>> {
  await auditEvent(staff.accountId, EVENT[read.kind ?? 'help_request'].replace('.decrypt', '.not_opened'), { ...what(read), reason: read.reason ?? null, role: staff.role, ...(lockdownId ? { lockdownId } : {}) });
  return { ...LOST, once };
}
function what(read: Read) {
  const kind = read.kind ?? 'help_request';
  return kind === 'registration' ? { accountId: read.subject?.toLowerCase() ?? null } : kind === 'question' ? { questionId: read.subject?.toLowerCase() ?? null } : { ticketId: read.ticketId?.toLowerCase() ?? null };
}
async function logRead(staff: Staff, read: Read, shown: Shows, breakGlass: string | null = null, again = false): Promise<void> {
  await auditEvent(staff.accountId, shown === 'replies' ? REPLIES_READ : EVENT[read.kind ?? 'help_request'], { ...what(read), reason: read.reason ?? null, role: staff.role, ...(shown === 'replies' ? { repliesShown: read.replies!() } : {}), ...(again ? { again: true } : {}), ...(breakGlass ? { breakGlass: true, lockdownId: breakGlass } : {}) });
}

/** L368 review: is this account held now (an open hold)? Operational store only; reads no content. */
export async function isHeld(accountId: string): Promise<boolean> {
  return ((await getPool('operational').query(
    `SELECT 1 FROM operational.staff_holds WHERE account_id = $1 AND released_at IS NULL LIMIT 1`, [accountId])).rowCount ?? 0) > 0;
}

/** A different admin releases a hold, with a typed reason. Logged. */
export async function releaseHold(admin: Staff, holdId: string, note: string): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'reason_required' | 'not_yourself' | 'not_found' }> {
  if (admin.role !== 'admin') return { ok: false, reason: 'forbidden' };
  const why = note.trim();
  if (!why) return { ok: false, reason: 'reason_required' };
  if (!/^[0-9a-f-]{36}$/i.test(holdId)) return { ok: false, reason: 'not_found' };
  const h = (await getPool('operational').query(`SELECT account_id FROM operational.staff_holds WHERE id = $1 AND released_at IS NULL`, [holdId])).rows[0];
  if (!h) return { ok: false, reason: 'not_found' };
  if (String(h.account_id).toLowerCase() === admin.accountId.toLowerCase()) return { ok: false, reason: 'not_yourself' };
  const r = await getPool('operational').query(
    `UPDATE operational.staff_holds SET released_at = now(), released_by = $2, release_note = $3 WHERE id = $1 AND released_at IS NULL RETURNING account_id`,
    [holdId, admin.accountId, why.slice(0, 300)]);
  if (!r.rowCount) return { ok: false, reason: 'not_found' };
  const freed = String(r.rows[0].account_id).toLowerCase();
  for (const k of countedReads.keys()) if (k.startsWith(freed + '|')) countedReads.delete(k);
  granted.delete(freed); // the count starts again after a person's review
  await auditEvent(admin.accountId, 'decrypt.released', { holdId, reason: why.slice(0, 200), role: admin.role });
  return { ok: true };
}

export type MonitorRow = { staffRef: string; reads: number; lastAt: string; state: 'logged' | 'held' };
export type HeldRow = { holdId: string; staffRef: string; readsInWindow: number; heldAt: string };

/** AD-18: today's reads per staff reference (counts only) and the open holds. Today = since midnight SAST. */
export async function decryptMonitor(opts: { at?: Date } = {}): Promise<{ today: MonitorRow[]; held: HeldRow[]; perWindow: number; windowSeconds: number }> {
  const { perWindow, windowSeconds } = decryptRate();
  // L372: "today" is the SAST calendar day of `at` (default: the database's now), bounded at BOTH ends, so the count is
  // a function of the day asked about, never of the moment a test happens to run (no midnight flake).
  const rows = (await getPool('audit').query(
    `WITH d AS (SELECT date_trunc('day', coalesce($1::timestamptz, now()) AT TIME ZONE 'Africa/Johannesburg') AS local_day)
     SELECT actor, count(*)::int AS reads, max(at) AS last FROM audit.log, d
      WHERE (${FIELD_READS} OR event_type = 'question.decrypt')
        AND at >= (d.local_day AT TIME ZONE 'Africa/Johannesburg')
        AND at < ((d.local_day + interval '1 day') AT TIME ZONE 'Africa/Johannesburg')
      GROUP BY actor ORDER BY count(*) DESC LIMIT 200`, [opts.at ?? null])).rows;
  const holds = (await getPool('operational').query(
    `SELECT id, account_id::text AS account, reads_in_window, held_at FROM operational.staff_holds WHERE released_at IS NULL ORDER BY held_at`)).rows;
  const heldSet = new Set(holds.map((h) => String(h.account).toLowerCase()));
  return {
    today: rows.map((r) => ({ staffRef: staffRef(r.actor), reads: r.reads, lastAt: (r.last as Date).toISOString(), state: heldSet.has(String(r.actor).toLowerCase()) ? 'held' : 'logged' })),
    held: holds.map((h) => ({ holdId: h.id, staffRef: staffRef(h.account), readsInWindow: h.reads_in_window, heldAt: (h.held_at as Date).toISOString() })),
    perWindow, windowSeconds
  };
}

let overallCeiling: number | null = null;
/** Tests only: move the overall ceiling (the shared test database holds every earlier test's reads); null = config. */
export function _setOverallCeilingForTests(n: number | null): void { overallCeiling = n; }

/** Tests only: forget this process's floor counts (as a restart would). */
export function _resetForTests(): void { countedReads.clear(); granted.clear(); readTickets.clear(); lastRefusalLogged.clear(); glassGranted.clear(); knownHeld.clear(); openedQuestions.clear(); }

/** Tests only: make the guard's own audit-store reads fail, as in an audit outage (L365). Writes are not affected. */
export function _blindAuditForTests(on: boolean): void { auditFailsForTests = on; }

/** Tests only: make the guard's first operational read (lockdown and hold) fail, as in an operational outage (L365 review). */
export function _blindOperationalForTests(on: boolean): void { opFailsForTests = on; }
