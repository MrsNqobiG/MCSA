import { fail, redirect } from '@sveltejs/kit';
import { expertQueue, contactOnClaim } from '$lib/server/triage';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import type { Actions, PageServerLoad } from './$types';
import { getPool } from '$lib/server/db';
import { claimResult, sweepTimeouts, recordProgress, closeTicket, CLOSE_OUTCOMES, CLOSE_OUTCOME_CHOICES, returnedFor, handBackHeld, heldOutOf, RETURNED_LINE, type ProgressKind } from '$lib/server/triage';
import { decryptField } from '$lib/server/crypto';
import { auditEvent } from '$lib/server/audit';
import { expertBookingsWithMembers, decideBooking, setOnCall, onCallState } from '$lib/server/bookings';
import { recordStaffRead } from '$lib/server/staff-read';
import { beforeDecrypt, isHeld } from '$lib/server/decrypt-guard';
import { queueMark, type QueueMark } from '$lib/server/queue-watch';
import { log } from '$lib/server/log';

/**
 * E4 Expert dashboard (M1 slice: the Tier-1 claim view).
 * Server-side authorisation — UI hiding is never access control (CLAUDE.md §2).
 * Viewing a ticket's content is a justification checkpoint (NODE C1): the "why"
 * is required and logged; the list view shows metadata only, nothing decrypted.
 * M3.0: a PENDING expert (not yet verified by a person) is sent to the design's E3 wall and can
 * neither list, claim nor view a ticket — the actions refuse with 403 (authz.ts, audited by script).
 */
/** L301: one page of the queue. The count line is the whole queue's, never the page's. */
const PAGE_SIZE = 50;
const OPEN = `status IN ('open','broadcast','fallback')`;

type Snapshot = { counts: { total: number; tier1: number }; mark: QueueMark; rows: Record<string, any>[]; page: number; pages: number };
const errName = (e: unknown) => (e instanceof Error ? e.name : 'unknown'); // the name only: an error message can carry data

/** the count and the page come from ONE snapshot (review, 10 Nov), so the line and the list never disagree */
async function queueSnapshot(url: URL): Promise<Snapshot> {
  const client = await getPool('clinical').connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const counts = (await client.query(
      `SELECT count(*)::int AS total, (count(*) FILTER (WHERE severity_tier = 1))::int AS tier1 FROM clinical.crisis_tickets WHERE ${OPEN}`
    )).rows[0] as { total: number; tier1: number };
    const mark = await queueMark(client); // L313: the live banner's baseline, from this snapshot (one definition: queue-watch.ts)
    const pages = Math.max(1, Math.ceil(counts.total / PAGE_SIZE));
    // any page number he types or keeps from an old link lands on a real page (never an empty queue, never an error)
    const asked = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
    const page = Math.min(pages, Math.max(1, Number.isFinite(asked) ? asked : 1));
    // L402 (operator 6 Dec, "All urgent shown, newest first"; 8 Dec, "Pages, never hidden"): every urgent request first,
    // newest alert round first, then the rest (triage.ts expertQueue: one order, tested there). The queue is live: a
    // ticket claimed on an earlier page moves the rest up by one, so the next page can skip one; page 1 is one tap away.
    const rows = await expertQueue(PAGE_SIZE, (page - 1) * PAGE_SIZE, client);
    await client.query('COMMIT');
    return { counts, mark, rows, page, pages };
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

const NO_CONTACT_LINE = 'Record first contact before closing: a ticket is never closed on a man nobody has reached.';

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  // L306 (review, 10 Nov): never kept by the browser, so Back on a shared device cannot bring a man's words back
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  // gate-7 #55: the waiting list may fail to load; his OWN claimed tickets are read on their own below, so a queue
  // failure never hides a man he is already holding. A failed sweep only means the list may be a little stale.
  const swept = await sweepTimeouts().then(() => true, (e: unknown) => { log.error('expert sweep failed', { route: '/expert', reason: errName(e) }); return false; });
  let snap: Snapshot | null = null;
  try { snap = await queueSnapshot(url); }
  catch (e) { log.error('expert queue failed', { route: '/expert', reason: errName(e) }); }
  const counts = snap?.counts ?? { total: 0, tier1: 0 };
  const rows = snap?.rows ?? [];
  const page = snap?.page ?? 1;
  const pages = snap?.pages ?? 1;
  // a failed list has no baseline: the live banner then counts from nothing, so any open ticket shows as new (never hidden)
  const mark: QueueMark = snap?.mark ?? { open: 0, latest: null };
  // M3.6/M3.7: his session requests and his on-call switch (plain forms; work without JS)
  const booked = await expertBookingsWithMembers(me.accountId);
  await recordStaffRead(me, booked.map((b: Record<string, any>) => b.memberId as string), 'booking'); // L350: N33; the id stays on the server
  // named fields, not a spread: a spread of an untyped row reaches the page typed as having only the fields set here
  const bookings = booked.map((b: Record<string, any>) => ({ id: b.id as string, memberHandle: b.memberHandle as string, mode: b.mode as string, day: b.day as string, time: b.time as string,
    startsAt: b.startsAt as Date | null, status: b.status as string, createdAt: new Date(b.createdAt).toISOString() })); // memberId stays on the server
  const onCall = await onCallState(me.accountId);
  // ST5: HIS claimed tickets, each a lease he renews with a progress event — metadata only, nothing decrypted
  const mine = (await getPool('clinical').query(
    `SELECT t.id, t.created_at, t.severity_tier, t.lease_until,
            EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'progress'
                      AND e.meta->>'kind' = 'contact' AND e.at >= t.claimed_at) AS contacted
       FROM clinical.crisis_tickets t
      WHERE t.status = 'claimed' AND t.claimed_by = $1 ORDER BY t.claimed_at LIMIT 20`, [me.accountId])).rows; // gate 8 #37: contact on THIS claim
  const returned = await returnedFor(me.accountId);
  return {
    closeChoices: CLOSE_OUTCOME_CHOICES, // L402: the close buttons come from config, never hard-coded
    mark,
    tickets: rows.map((r: Record<string, any>) => ({ id: r.id as string, source: r.source as string, severity_tier: r.severity_tier as number | null, status: r.status as string, created_at: r.created_at.toISOString(), timeout_at: r.timeout_at?.toISOString() ?? null, waiting_since: r.waiting_since?.toISOString() ?? null })),
    mine: mine.map((r: Record<string, any>) => ({ id: r.id as string, created_at: (r.created_at as Date).toISOString(), severity_tier: r.severity_tier as number | null, lease_until: r.lease_until ? (r.lease_until as Date).toISOString() : null, contacted: r.contacted === true })),
    returned, returnedLine: RETURNED_LINE, bookings, onCall,
    queueFailed: snap === null, swept,
    queue: { total: counts.total, tier1: counts.tier1, page, pages, from: rows.length ? (page - 1) * PAGE_SIZE + 1 : 0, to: (page - 1) * PAGE_SIZE + rows.length,
      nextCount: Math.min(PAGE_SIZE, Math.max(0, counts.total - page * PAGE_SIZE)), size: PAGE_SIZE }
  };
};

export const actions: Actions = {
  // ST5: first contact made / still with him — renews the claim lease while the claim is still his
  progress: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const form = await request.formData();
    const ticketId = String(form.get('ticketId') ?? '');
    const kind = String(form.get('kind') ?? '') as ProgressKind;
    if (!/^[0-9a-f-]{36}$/i.test(ticketId)) return fail(400, { message: 'Bad request.' });
    const res = await recordProgress(ticketId, me.accountId, kind);
    if (res.ok) return { progress: kind };
    if (res.reason === 'returned') return fail(409, { message: RETURNED_LINE });
    return fail(400, { message: res.reason === 'bad_kind' ? 'Bad request.' : 'That ticket is not claimed by you.' });
  },
  // L391/L394: close a ticket he holds and has reached on this claim. Two steps (closing cannot be undone): the first tap
  // asks him to confirm; only a confirmed post closes. The outcome words are CLINICIAN-UNSIGNED (config/triage.v0.json)
  close: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const form = await request.formData();
    const ticketId = String(form.get('ticketId') ?? '');
    const outcome = String(form.get('outcome') ?? '');
    if (!/^[0-9a-f-]{36}$/i.test(ticketId) || !CLOSE_OUTCOME_CHOICES.some((o) => o.value === outcome)) return fail(400, { message: 'Bad request.' });
    // L402 gate 8 (#37): the asking step refuses as the close would, so he is never asked to confirm a close that fails
    if (form.get('confirm') !== 'yes') return (await contactOnClaim(ticketId, me.accountId)) ? { confirmClose: { ticketId, outcome } } : fail(409, { message: NO_CONTACT_LINE });
    const res = await closeTicket(ticketId, me.accountId, outcome);
    if (res.ok) return { closed: true };
    if (res.reason === 'no_contact') return fail(409, { message: NO_CONTACT_LINE });
    if (res.reason === 'returned') return fail(409, { message: RETURNED_LINE });
    if (res.reason === 'held') return fail(403, { message: 'Your reads are on hold, so you cannot close tickets. An admin can release the hold.' });
    return fail(400, { message: res.reason === 'bad_outcome' ? 'Bad request.' : 'That ticket is not claimed by you.' });
  },
  oncall: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const form = await request.formData();
    const res = await setOnCall(me.accountId, String(form.get('active')) === 'true');
    return res.ok ? { oncall: res.active } : fail(400, { message: 'Could not change the on-call switch.' });
  },
  book: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const form = await request.formData();
    const id = String(form.get('id') ?? '');
    const decision = String(form.get('decision') ?? '');
    if (!/^[0-9a-f-]{36}$/i.test(id) || !['confirmed', 'declined'].includes(decision)) return fail(400, { message: 'Bad request.' });
    const res = await decideBooking(me.accountId, id, decision as 'confirmed' | 'declined');
    return res.ok ? { booked: decision } : fail(400, { message: 'That request is not yours or was already decided.' });
  },
  claim: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const form = await request.formData();
    const ticketId = String(form.get('ticketId') ?? '');
    if (!ticketId) return fail(400, { message: 'missing ticketId' });
    // L368 review: a ticket handed back from him because he is held is not his to claim again while the hold stands
    // (each loop would restart the alerts). Any other ticket he may still claim (L352). A failed check never blocks.
    if (await isHeld(me.accountId).catch(() => false) && await heldOutOf(ticketId, me.accountId).catch(() => false)) {
      return fail(403, { held: true, message: 'This ticket went back to the queue because your reads are held for review. Another on-call professional will take it. You can still claim other tickets.' }); // ⟦COPY-UNREVIEWED⟧
    }
    const result = await claimResult(ticketId, me.accountId);
    return { claimed: result === 'won' || result === 'yours', already: result === 'yours', gone: result === 'gone' };
  },
  view: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const form = await request.formData();
    const ticketId = String(form.get('ticketId') ?? '');
    const why = String(form.get('why') ?? '').trim();
    if (!/^[0-9a-f-]{36}$/i.test(ticketId)) return fail(400, { message: 'Bad request.' });
    if (!why) return fail(400, { message: 'A reason is required to view clinical content (justification checkpoint).' });
    const { rows } = await getPool('clinical').query(
      `SELECT content_enc, claimed_by FROM clinical.crisis_tickets WHERE id = $1`,
      [ticketId]
    );
    if (!rows.length) return fail(404, { message: 'no such ticket' });
    if (rows[0].claimed_by !== me.accountId) return fail(403, { message: 'claim the ticket first' });
    // L352 (AD-18): many reads at once are held for a person to review. The hold stops reading only; claiming,
    // "First contact made" and the man's numbers are untouched. ⟦COPY-UNREVIEWED⟧
    const guard = await beforeDecrypt(me, { ticketId, reason: why, claimed: true }); // claimed: checked just above
    if (!guard.ok && guard.lockdown) return fail(403, { held: true, message: 'Reading help-request words is paused for every staff account: a security lockdown. You have already read this claimed ticket once during it (break-glass). Two admins review the lockdown. You can still claim tickets and record first contact.' });
    if (!guard.ok) {
      // L368 (review F4): he cannot read it, and while his claim stood nobody else could. It goes back to the queue
      // now, so another professional can claim and read it; the man is never left waiting on a held account.
      const back = await handBackHeld(ticketId, me.accountId).catch(() => false);
      return fail(403, { held: true, message: back
        ? 'Your reads are held for review: many help requests were read from this account in a short time. An admin reviews it. This ticket has gone back to the queue so another professional can read it and reach him. You can still claim tickets and record first contact.'
        : 'Your reads are held for review: many help requests were read from this account in a short time. An admin reviews it. You can still claim tickets and record first contact. Ask another on-call professional to read this one.' });
    }
    // (the guard has written the clinical.decrypt audit entry, with the ticket and the reason, before saying yes)
    await getPool('clinical').query(
      `INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'decrypted', $2)`,
      [ticketId, JSON.stringify({ by: me.accountId })]
    );
    const content = rows[0].content_enc ? decryptField(rows[0].content_enc) : '(no text content)';
    // L358: under a lockdown his claimed ticket is still readable, once, as a logged break-glass read ⟦COPY-UNREVIEWED⟧
    return { viewed: ticketId, content, ...(guard.ok && guard.breakGlass ? { message: 'Read during a security lockdown, once, for the ticket you claimed. Logged as break-glass.' } : {}) };
  }
};
