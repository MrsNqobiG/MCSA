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
type Kind = ReadKind | 'help_request' | 'help_request_lost' | 'help_request_replies' | 'expert_document' | 'expert_decision' | 'expert_registration' | 'expert_registration_lost' | 'expert_question' | 'expert_question_lost';
type Role = 'expert' | 'moderator' | 'admin' | 'staff';


// ⟦COPY-UNREVIEWED⟧. One line for every kind of post or profile check (security review, 10 Nov): different words per
// queue would tell whoever holds his phone which queue his post was on.
const CHECKING = 'read something of yours, while checking posts and profiles';
const WHO: Record<Role, string> = { expert: 'A verified professional', moderator: 'A moderator', admin: 'An administrator', staff: 'A staff member' };
const PURPOSE: Record<Kind, string> = {
  help_request: 'read your help request, to respond to it',
  help_request_lost: 'opened your help request, but could not read your words', // L942 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
  help_request_replies: 'opened your help request. Your own words could not be read, but what the team wrote to you could', // L942 ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
  // L350 review: the same neutral words for every kind of post check. A line must never tell whoever holds his phone
  // that a post was held for a distress check, or that someone reported him (shared or watched phones).
  distress_review: CHECKING,
  report_review: CHECKING,
  rally_review: CHECKING,
  report_filed: 'read a report you made, to decide on it',
  booking: 'saw your session request, to answer it',
  expert_file: 'read your professional details, to verify you',
  crew_request: 'read what you asked for about a crew, to answer it', // F7 ⟦COPY-UNREVIEWED⟧
  fund_request: "read what you asked the brother's fund, to decide on it", // F15 ⟦COPY-UNREVIEWED⟧
  fund_request_lost: "saw what you asked the brother's fund for, but could not open your note", // L942 ⟦COPY-UNREVIEWED⟧
  contact_note: 'read what you wrote to the team, to answer it', // F38 ⟦COPY-UNREVIEWED⟧
  contact_note_lost: 'saw that you wrote to the team, but could not open your words', // L942 ⟦COPY-UNREVIEWED⟧
  second_look: 'read what you wrote and the decision about it, for your second look', // F5 ⟦COPY-UNREVIEWED⟧
  fireside_request: 'read your Fireside request, to decide on it', // L622 (session C) ⟦COPY-UNREVIEWED⟧
  expert_document: 'opened one of your professional documents, to verify you',
  expert_decision: 'made a verification decision about you',
  expert_registration: 'read your registration number, to verify you',
  expert_registration_lost: 'asked for your registration number, but it could not be opened', // L942 ⟦COPY-UNREVIEWED⟧
  expert_question: 'opened the question you asked, to answer it', // ⟦COPY-UNREVIEWED⟧
  expert_question_lost: 'opened the question you asked, but could not read your words' // L942 ⟦COPY-UNREVIEWED⟧
};

const READ_WINDOW_MS = 10 * 60_000;

export type AccessLine = { at: string; role: Role; who: string; what: Kind; purpose: string };

const asRole = (r: unknown): Role | null => (r === 'expert' || r === 'moderator' || r === 'admin' ? r : null);

/** His list, newest first (at most `limit` lines). Only reads by someone else; only these columns ever leave. */
export async function accessLogFor(accountId: string, limit = 500): Promise<AccessLine[]> {
  if (!UUID.test(accountId)) return [];
  const me = accountId.toLowerCase();
  const tickets = (await getPool('clinical').query(`SELECT id::text AS id FROM clinical.crisis_tickets WHERE raised_by = $1`, [accountId])).rows.map((r) => r.id as string);
  const creds = (await getPool('operational').query(`SELECT id::text AS id FROM operational.expert_credentials WHERE account_id = $1`, [accountId])).rows.map((r) => r.id as string);
  const asked = (await getPool('clinical').query(`SELECT id::text AS id FROM clinical.expert_questions WHERE asked_by = $1`, [accountId])).rows.map((r) => r.id as string);
  const { rows } = await getPool('audit').query(
    `SELECT at, actor, event_type, meta->>'role' AS role, meta->>'what' AS what FROM audit.log
      WHERE actor <> $1 AND (
            (event_type = 'record.read' AND meta->'subjects' ? $1)
         OR (event_type IN ('clinical.decrypt', 'clinical.replies_read', 'clinical.not_opened') AND lower(meta->>'ticketId') = ANY($2))
         OR (event_type IN ('question.decrypt', 'question.not_opened') AND lower(meta->>'questionId') = ANY($5))
         OR (event_type = 'credential.viewed' AND lower(meta->>'credentialId') = ANY($3))
         OR (event_type IN ('expert.verified', 'expert.declined') AND lower(meta->>'accountId') = $1)
         OR (event_type IN ('registration.decrypt', 'registration.not_opened') AND lower(meta->>'accountId') = $1))
      ORDER BY chain_seq DESC NULLS LAST, id DESC LIMIT $4`,
    [me, tickets, creds, Math.min(Math.max(1, limit), 500), asked]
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
      r.event_type === 'record.read' ? ((['distress_review', 'report_review', 'report_filed', 'rally_review', 'booking', 'expert_file', 'fireside_request', 'crew_request', 'second_look', 'fund_request', 'fund_request_lost', 'contact_note', 'contact_note_lost'] as const).find((k) => k === r.what) ?? null)
      : r.event_type === 'clinical.decrypt' ? 'help_request'
      : r.event_type === 'clinical.not_opened' ? 'help_request_lost'
      : r.event_type === 'clinical.replies_read' ? 'help_request_replies'
      : r.event_type === 'credential.viewed' ? 'expert_document'
      : r.event_type === 'question.decrypt' ? 'expert_question'
      : r.event_type === 'question.not_opened' ? 'expert_question_lost'
      : r.event_type === 'registration.decrypt' ? 'expert_registration'
      : r.event_type === 'registration.not_opened' ? 'expert_registration_lost'
      : 'expert_decision';
    // the clinical events are only ever done by a verified expert (expert/+page.server.ts); a reader whose account is gone is "a staff member"
    const role: Role = asRole(r.role) ?? actorRoles.get(r.actor) ?? (r.event_type.startsWith('clinical.') ? 'expert' : 'staff');
    if (!what) continue;
    const at = (r.at as Date).getTime();
    const key = r.actor + '|' + what;
    const last = kept.get(key);
    if (last !== undefined && last - at < READ_WINDOW_MS) continue; // rows are newest first
    kept.set(key, at);
    out.push({ at: (r.at as Date).toISOString(), role, who: WHO[role], what, purpose: PURPOSE[what] });
  }
  return out;
}
