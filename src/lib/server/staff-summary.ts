/**
 * L434 — the staff summary for the in-phone staff shells (operator, 21 Nov: staff get the native pages AND in-phone
 * versions, both calling the same server code). COUNTS AND STATES ONLY: never a man's words, a handle, a ticket id or a
 * decision. Every man's-words view and every decision stays on the native route (/expert, /verify, /review, /moderate),
 * so the justification ("why") checkpoint, the MFA gate and the crisis claim exist in one place only.
 * Each block is returned only for a role allowed to see that queue. A staff session without its second factor gets no
 * counts at all, only { role, mfaEnrolled: false }, so the shell can send him to /mfa/enrol.
 * The open-ticket and open-review definitions match the native pages' own (/expert OPEN, /review queue='distress');
 * the moderation counts come from the same lib functions /moderate uses.
 */
import { getPool } from './db';
import { isStaff, isPendingExpert, needsMfaEnrolment } from './authz';
import { onCallState } from './bookings';
import { openReportsWithSubjects } from './reports';
import { openRallyRequests, wordsInReview } from './rally';
import { roomHealth, type RoomHealth } from './room-health';

type Session = NonNullable<App.Locals['session']>;
export type ExpertStatus = 'none' | 'pending' | 'verified' | 'declined';
export interface StaffSummary {
  role: Session['role'];
  mfaEnrolled: boolean;
  expert?: { status: ExpertStatus; onCall: boolean | null; tier1Open: number | null; mineClaimed: number | null; bookingsToday: number | null };
  verify?: { pending: number };
  review?: { open: number };
  moderate?: { reports: number; rallies: number; words: number; rooms: RoomHealth[] | null };
}

const OPEN = `status IN ('open','broadcast','fallback')`; // the same definition as /expert's queue (crisis path, session A)
const n = (r: { rows: { n: number }[] }) => Number(r.rows[0]?.n ?? 0);

/** null = not staff and not a pending expert (the endpoint answers 403). */
export async function staffSummary(s: Session): Promise<StaffSummary | null> {
  const pending = isPendingExpert(s);
  if (!pending && !isStaff(s, ['expert', 'moderator', 'admin'])) return null;
  const out: StaffSummary = { role: s.role, mfaEnrolled: !!s.mfaEnrolled };

  // a pending expert sees only his own status (pending experts reach no user content, CLAUDE.md §4)
  if (pending) {
    out.expert = { status: s.expertStatus as ExpertStatus, onCall: null, tier1Open: null, mineClaimed: null, bookingsToday: null };
    return out;
  }
  // a staff session without its second factor: no counts until he enrols (the shell links /mfa/enrol)
  if (needsMfaEnrolment(s)) { out.mfaEnrolled = false; return out; }

  const cl = getPool('clinical');
  const op = getPool('operational');
  if (isStaff(s, ['expert'])) {
    const [tier1, mine, today, oc] = await Promise.all([
      cl.query(`SELECT (count(*) FILTER (WHERE severity_tier = 1))::int AS n FROM clinical.crisis_tickets WHERE ${OPEN}`),
      cl.query(`SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE status = 'claimed' AND claimed_by = $1`, [s.accountId]),
      op.query(`SELECT count(*)::int AS n FROM operational.bookings WHERE expert_account_id = $1 AND status = 'confirmed'
                  AND (starts_at AT TIME ZONE 'Africa/Johannesburg')::date = (now() AT TIME ZONE 'Africa/Johannesburg')::date`, [s.accountId]),
      onCallState(s.accountId)
    ]);
    out.expert = { status: 'verified', onCall: oc?.active ?? false, tier1Open: n(tier1), mineClaimed: n(mine), bookingsToday: n(today) };
  }
  if (isStaff(s, ['moderator', 'admin'])) {
    out.verify = { pending: n(await op.query(
      `SELECT count(*)::int AS n FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id
        WHERE a.role = 'expert' AND a.expert_status = 'pending' AND p.submitted_at IS NOT NULL`)) };
    const [reports, rallies, words, rooms] = await Promise.all([openReportsWithSubjects(1000), openRallyRequests(), wordsInReview(), roomHealth().catch(() => null)]); // review U10: D1 failing never takes D2's counts with it
    out.moderate = { reports: reports.items.length, rallies: rallies.length, words: words.length, rooms }; // U10: D1, counts per room only
  }
  if (isStaff(s, ['moderator', 'expert', 'admin'])) {
    out.review = { open: n(await cl.query(`SELECT count(*)::int AS n FROM clinical.review_items WHERE queue = 'distress' AND status = 'open' AND (follow_up_at IS NULL OR follow_up_at <= now())`)) };
  }
  return out;
}
