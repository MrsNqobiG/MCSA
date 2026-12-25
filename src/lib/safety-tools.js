// N10 Block and N9 Report (Batch 06/08, reviewed 19 Dec 2026): pure helpers for the block screen and the report sheet.
// Both actions are real server calls — POST /api/dm { block, on } (src/lib/server/dm.ts setBlock, the same block A15
// and A20 use) and POST /api/reports (src/lib/server/reports.ts). These helpers only check input before the request
// and turn the server's answer into one plain line; they decide nothing else.
// Gemini's mute, DM heavy-words nudge, worried-flag and demo blocked-list helpers were removed with their screens.

/** Handles as the server accepts them for a block (src/routes/api/dm/+server.ts: 3–24 characters). */
const HANDLE_RE = /^[A-Za-z0-9_]{3,24}$/;

/**
 * Clean a handle from the address bar before it is shown or sent.
 * @param {unknown} raw
 * @returns {string | null} the handle, or null when it cannot be a handle
 */
export function cleanBlockHandle(raw) {
  const s = typeof raw === 'string' ? raw.trim().replace(/^@/, '') : '';
  return HANDLE_RE.test(s) ? s : null;
}

/** F30: what is true while a block, mute or report waits. @param {string} reason */
export const notYet = (reason) => (reason === 'offline' || !reason ? 'MCSA has not answered yet.' : "MCSA couldn't do it yet.") + ' It is kept on this phone and goes by itself, as long as you stay signed in here.';

/**
 * F30: what he is told after Block (message-store.ts actSafe). "Blocked" only when the server said so; "waits" is kept on
 * his phone and goes by itself.
 * @param {'done' | 'waits' | 'refused' | 'unkept'} state
 * @param {string} reason
 * @returns {{ state: 'blocked' | 'waits' | 'signed_out' | 'not_found' | 'failed', line: string }}
 */
export function blockOutcome(state, reason) {
  if (state === 'done') return { state: 'blocked', line: 'Blocked. Nobody was told.' };
  if (state === 'waits') return { state: 'waits', line: notYet(reason) };
  if (reason === 'signed_out') return { state: 'signed_out', line: 'Sign in first. A block belongs to your account. Nothing was changed.' };
  if (reason === 'other_man') return { state: 'signed_out', line: 'Someone else is signed in on this phone. Nothing was changed.' };
  if (reason === 'not_found') return { state: 'not_found', line: 'No member with that handle. Nothing was changed.' };
  if (state === 'unkept') return { state: 'failed', line: "MCSA didn't answer, so we can't say if he is blocked. Check your signal and try again." };
  return { state: 'failed', line: "Couldn't block right now. Nothing was changed. Try again in a moment." };
}

/** N9 report categories (copy from config/posts-rally-wins.v0.json n9, Batch 06 — kept here so the sheet stands alone). */
export const REPORT_CATEGORIES = Object.freeze([
  { id: 'harassment', label: 'Harassment, bullying, or shaming' },
  { id: 'hate_or_threats', label: 'Hate speech or threats of harm' },
  { id: 'identifying_info', label: 'Shares a real name, phone number, or identifying detail' },
  { id: 'spam_or_scam', label: 'Spam, selling, or scam' },
  { id: 'other_rule', label: 'Breaks another house rule' }
]);
/** The server keeps at most 300 characters of reason (src/routes/api/reports/+server.ts). */
export const REPORT_REASON_MAX = 300;

/**
 * The reason line sent with a report: the chosen rule, then his optional note, cut to what the server accepts.
 * @param {unknown} categoryId
 * @param {unknown} note
 * @returns {string | null} null when no known rule was chosen (nothing is sent)
 */
export function buildReportReason(categoryId, note) {
  const cat = REPORT_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return null;
  const n = typeof note === 'string' ? note.trim() : '';
  return (n ? `${cat.label} — ${n}` : cat.label).slice(0, REPORT_REASON_MAX);
}

/**
 * F30: what he is told after a report (message-store.ts actSafe).
 * @param {'done' | 'waits' | 'refused' | 'unkept'} state
 * @param {string} reason
 * @param {{ already?: unknown }} [body]
 * @returns {{ state: 'sent' | 'waits' | 'signed_out' | 'not_found' | 'failed', line: string }}
 */
export function reportOutcome(state, reason, body = {}) {
  if (state === 'done') return { state: 'sent', line: body.already === true ? 'Already reported, thanks. A moderator still has it. Nobody is told who reported.' : 'Thanks. A moderator will look. Nobody is told who reported.' };
  if (state === 'waits') return { state: 'waits', line: reason === 'rate_limited' ? "You've sent a lot of reports this hour. This one is kept on this phone and goes later by itself, as long as you stay signed in here." : notYet(reason) };
  if (reason === 'signed_out') return { state: 'signed_out', line: 'Sign in first to report. Nothing was sent.' };
  if (reason === 'other_man') return { state: 'signed_out', line: 'Someone else is signed in on this phone. Nothing was sent.' };
  if (reason === 'not_found') return { state: 'not_found', line: "We couldn't find that post or member. Nothing was sent." };
  if (state === 'unkept') return { state: 'failed', line: "MCSA didn't answer, so we can't say if it was sent. Check your signal and try again." };
  return { state: 'failed', line: "Couldn't send the report. Nothing was sent. Try again in a moment." };
}
