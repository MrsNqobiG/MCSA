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

/**
 * Turn the answer to POST /api/dm { block } into the screen's state. Only `{ ok: true }` from the server counts as
 * blocked; every other answer (signed out, not found, rate limited, error, timeout) says plainly that nothing changed.
 * @param {number | null} status HTTP status, or null when the request never got an answer (offline, timeout)
 * @param {unknown} body the parsed JSON body, if any
 * @returns {{ state: 'blocked' | 'signed_out' | 'not_found' | 'failed', line: string }}
 */
export function blockOutcome(status, body) {
  const b = /** @type {{ ok?: unknown, reason?: unknown } | null} */ (body && typeof body === 'object' ? body : null);
  if (status === 200 && b?.ok === true) return { state: 'blocked', line: 'Blocked. Nobody was told.' };
  if (status === 401) return { state: 'signed_out', line: 'Sign in first — a block belongs to your account. Nothing was changed.' };
  if (status === 400 && b?.reason === 'not_found') return { state: 'not_found', line: 'No member with that handle. Nothing was changed.' };
  if (status === 404) return { state: 'not_found', line: 'No member with that handle. Nothing was changed.' };
  return { state: 'failed', line: "Couldn't block right now — nothing was changed. Try again when you have signal." };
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
 * Turn the answer to POST /api/reports into the sheet's state. Only `{ ok: true }` counts as sent.
 * @param {number | null} status HTTP status, or null when there was no answer (offline, timeout)
 * @param {unknown} body
 * @returns {{ state: 'sent' | 'signed_out' | 'not_found' | 'rate_limited' | 'failed', line: string }}
 */
export function reportOutcome(status, body) {
  const b = /** @type {{ ok?: unknown } | null} */ (body && typeof body === 'object' ? body : null);
  if (status === 200 && b?.ok === true) return { state: 'sent', line: 'Thanks. A moderator will look. Nobody is told who reported.' };
  if (status === 401) return { state: 'signed_out', line: 'Sign in first to report. Nothing was sent.' };
  if (status === 404) return { state: 'not_found', line: "We couldn't find that post or member. Nothing was sent." };
  if (status === 429) return { state: 'rate_limited', line: "You've sent a lot of reports this hour. Nothing was sent — try again later." };
  return { state: 'failed', line: "Couldn't send the report — nothing was sent. Try again when you have signal." };
}
