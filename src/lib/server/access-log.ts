import { getPool } from './db';
import { UUID } from './staff-read';
export { recordStaffRead, type ReadKind } from './staff-read';

/**
 * L350 — "Who has seen my record" (screen N33; Pro spec C14: "the access log lists every reader").
 *
 * Every time a staff page SHOWS a man's data, the page records one audit entry naming the men whose data was on
 * screen (their pseudonymous account ids), the reader's ROLE and what kind of read it was. The man then reads his
 * own list: role, purpose in plain words, time. He never sees:
 *  - the reader's account id or handle (staff are named by role only, N33 "never other men's identities");
 *  - the typed reason the reader gave (it can hold clinical words; the reason stays in the chain for audit);
 *  - another man, or the row (ticket or post) that was read.
 * Drawn from the hash-chained audit log, so a line cannot be quietly removed later.
 * Words marked ⟦COPY-UNREVIEWED⟧: plain English written by the build, not yet reviewed.
 */
import type { ReadKind } from './staff-read';
type Kind = ReadKind | 'help_request' | 'expert_document' | 'expert_decision' | 'expert_registration' | 'expert_question' | 'shared_details' | 'supervision' | 'session_note' | 'journal_copy' | 'tool_count';
type Role = 'expert' | 'moderator' | 'admin' | 'staff';


// ⟦COPY-UNREVIEWED⟧. One line for every kind of post or profile check (security review, 10 Nov): different words per
// queue would tell whoever holds his phone which queue his post was on.
const CHECKING = 'read something of yours, while checking posts and profiles';
const WHO: Record<Role, string> = { expert: 'A verified professional', moderator: 'A moderator', admin: 'An administrator', staff: 'A staff member' };
const PURPOSE: Record<Kind, string> = {
  help_request: 'read your help request, to respond to it',
  // L350 review: the same neutral words for every kind of post check. A line must never tell whoever holds his phone
  // that a post was held for a distress check, or that someone reported him (shared or watched phones).
  distress_review: CHECKING,
  report_review: CHECKING,
  rally_review: CHECKING,
  edit_history: CHECKING, // F227: the same neutral words, for the same reason
  report_filed: 'read a report you made, to decide on it',
  booking: 'saw your session request, to answer it',
  expert_file: 'read your professional details, to check them',
  crew_request: 'read what you asked for about a crew, to answer it', // F7 ⟦COPY-UNREVIEWED⟧
  fund_request: "read what you asked the brother's fund, to decide on it", // F15 ⟦COPY-UNREVIEWED⟧
  contact_note: 'read what you wrote to the team, to answer it', // F38 ⟦COPY-UNREVIEWED⟧
  grootman_leaving: 'saw that a grootman is stepping back, and who walks with him', // F151 ⟦COPY-UNREVIEWED⟧
  grootman_match: 'saw that you asked for a grootman, or could be one, to match two men', // F149 ⟦COPY-UNREVIEWED⟧
  grootman_support: 'read the notes of the team\'s support talks with you', // F175 ⟦COPY-UNREVIEWED⟧
  grootman_away: 'saw that a grootman is away for now, and who walks with him', // F160, neutral on purpose ⟦COPY-UNREVIEWED⟧
  grootman_warning: 'read a warning about your work as a grootman, and what you wrote about it', // F438 ⟦COPY-UNREVIEWED⟧
  grootman_break: 'saw that a grootman is on a break, and who walks with him', // F148 ⟦COPY-UNREVIEWED⟧
  second_look: 'read what you wrote and the decision about it, for your second look', // F5 ⟦COPY-UNREVIEWED⟧
  fireside_request: 'read your Fireside request, to decide on it', // L622 (session C) ⟦COPY-UNREVIEWED⟧
  expert_document: 'opened one of your professional documents, to verify you',
  expert_decision: 'made a verification decision about you',
  expert_registration: 'read your registration number, to verify you',
  shared_details: 'opened the name and area you shared, for your booking', // F155 ⟦COPY-UNREVIEWED⟧
  session_note: 'opened the notes about your session', // F352 ⟦COPY-UNREVIEWED⟧
  journal_copy: 'opened journal entries you sent', // F361 ⟦COPY-UNREVIEWED⟧
  tool_count: 'opened the tool count you sent', // F364 ⟦COPY-UNREVIEWED⟧
  talk_question: 'read a question you sent for a live talk, without your name', // F387 ⟦COPY-UNREVIEWED⟧
  supervision: 'read your messages with the on-call team, to support the professional who helps you', // F267 ⟦COPY-UNREVIEWED⟧ ⟦LEGAL-UNSIGNED⟧
  expert_question: 'opened the question you asked, to answer it' // ⟦COPY-UNREVIEWED⟧
};

/** kinds that come from their own event, never from a `record.read` line. Every other kind with words above is shown: none can be forgotten (F160) */
const FROM_EVENTS = new Set<string>(['help_request', 'expert_document', 'expert_decision', 'expert_registration', 'expert_question', 'shared_details', 'supervision', 'session_note', 'journal_copy', 'tool_count'] satisfies Exclude<Kind, ReadKind>[]);

const READ_WINDOW_MS = 10 * 60_000;

export type AccessLine = { at: string; role: Role; who: string; what: Kind; purpose: string };

const asRole = (r: unknown): Role | null => (r === 'expert' || r === 'moderator' || r === 'admin' ? r : null);

export const ACCESS_PAGE = 500;
/** His list, newest first: every line, or at most `limit`. Counted after reloads are folded (F496), so a page opened a thousand times can't push an older read off it. Only reads by someone else; only these columns ever leave. */
export async function accessLogFor(accountId: string, limit = Infinity): Promise<AccessLine[]> {
  if (!UUID.test(accountId)) return [];
  const me = accountId.toLowerCase();
  const tickets = (await getPool('clinical').query(`SELECT id::text AS id FROM clinical.crisis_tickets WHERE raised_by = $1`, [accountId])).rows.map((r) => r.id as string);
  const creds = (await getPool('operational').query(`SELECT id::text AS id FROM operational.expert_credentials WHERE account_id = $1`, [accountId])).rows.map((r) => r.id as string);
  const asked = (await getPool('clinical').query(`SELECT id::text AS id FROM clinical.expert_questions WHERE asked_by = $1`, [accountId])).rows.map((r) => r.id as string);
  const { rows } = await getPool('audit').query(
    `SELECT at, actor, event_type, meta->>'role' AS role, meta->>'what' AS what, meta->>'reason' AS reason FROM audit.log
      WHERE actor <> $1 AND (
            (event_type = 'record.read' AND meta->'subjects' ? $1)
         OR (event_type IN ('clinical.decrypt', 'supervision.decrypt') AND lower(meta->>'ticketId') = ANY($2))
         OR (event_type = 'question.decrypt' AND lower(meta->>'questionId') = ANY($4))
         OR (event_type = 'credential.viewed' AND lower(meta->>'credentialId') = ANY($3))
         OR (event_type IN ('expert.verified', 'expert.declined') AND lower(meta->>'accountId') = $1)
         OR (event_type IN ('registration.decrypt', 'details.decrypt', 'note.decrypt') AND lower(meta->>'accountId') = $1))
      ORDER BY chain_seq DESC NULLS LAST, id DESC`,
    [me, tickets, creds, asked]
  );
  // roles for the older events, which did not carry one: read from the account, never shown as an id
  const actorRoles = new Map<string, Role>();
  const need = [...new Set(rows.filter((r) => !asRole(r.role)).map((r) => r.actor as string))].filter((a) => UUID.test(a));
  if (need.length) {
    for (const r of (await getPool('operational').query(`SELECT id::text AS id, role FROM operational.accounts WHERE id = ANY($1::uuid[])`, [need])).rows) {
      const role = asRole(r.role);
      if (role) actorRoles.set(r.id, role);
    }
  }
  const out: AccessLine[] = [];
  // L350 review: a staff page reloaded ten times is one read, not ten lines that bury the rest. The same reader, the
  // same kind of read, within READ_WINDOW_MS of the line already kept, is folded into it (the chain keeps every entry).
  const kept = new Map<string, number>();
  for (const r of rows) {
    const what: Kind | null =
      r.event_type === 'record.read' ? (Object.hasOwn(PURPOSE, r.what) && !FROM_EVENTS.has(r.what) ? (r.what as Kind) : null)
      : r.event_type === 'clinical.decrypt' ? 'help_request'
      : r.event_type === 'supervision.decrypt' ? 'supervision'
      : r.event_type === 'credential.viewed' ? 'expert_document'
      : r.event_type === 'question.decrypt' ? 'expert_question'
      : r.event_type === 'note.decrypt' ? (r.reason === 'journal' ? 'journal_copy' : r.reason === 'tools' ? 'tool_count' : 'session_note')
      : r.event_type === 'details.decrypt' ? 'shared_details'
      : r.event_type === 'registration.decrypt' ? 'expert_registration'
      : 'expert_decision';
    // clinical.decrypt is only ever done by a verified expert (expert/+page.server.ts); a reader whose account is gone is "a staff member"
    const role: Role = asRole(r.role) ?? actorRoles.get(r.actor) ?? (r.event_type === 'clinical.decrypt' ? 'expert' : 'staff');
    if (!what) continue;
    const at = (r.at as Date).getTime();
    const key = r.actor + '|' + what;
    const last = kept.get(key);
    if (last !== undefined && last - at < READ_WINDOW_MS) continue; // rows are newest first
    if (out.length >= limit) break;
    kept.set(key, at);
    out.push({ at: (r.at as Date).toISOString(), role, who: WHO[role], what, purpose: PURPOSE[what] });
  }
  return out;
}
