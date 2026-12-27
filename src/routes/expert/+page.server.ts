import { fail, redirect } from '@sveltejs/kit';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import type { Actions, PageServerLoad } from './$types';
import { getPool } from '$lib/server/db';
import { claimResult, sweepTimeouts, recordProgress, returnedFor, handBackHeld, RETURNED_LINE, type ProgressKind } from '$lib/server/triage';
import { myClaimedWorries, waitingWorries } from '$lib/server/worried';
import { CUT_SQL, THREAD_SQL } from '$lib/server/care';
import { decryptField } from '$lib/server/crypto';
import { auditEvent } from '$lib/server/audit';
import { log } from '$lib/server/log';
import { expertBookingsWithMembers, decideBooking, setOnCall, onCallState } from '$lib/server/bookings';
import { devicesOf, pushPublicKey } from '$lib/server/staff-push';
import { recordStaffRead } from '$lib/server/staff-read';
import { beforeDecrypt } from '$lib/server/decrypt-guard';
import { answerHandover, claimBarred, handoversFor } from '$lib/server/desk';
import { heldWaiting } from '$lib/server/held-waiting';
import { fromLastNight } from '$lib/server/follow-up';
import { queueMark, type QueueMark } from '$lib/server/queue-watch';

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

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  // L306 (review, 10 Nov): never kept by the browser, so Back on a shared device cannot bring a man's words back
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  await sweepTimeouts();
  // the count and the page come from ONE snapshot (review, 10 Nov), so the line and the list never disagree
  const client = await getPool('clinical').connect();
  let counts: { total: number; tier1: number };
  let mark: QueueMark; // L313: the live banner's baseline, from this snapshot (one definition: queue-watch.ts)
  let rows: Record<string, any>[];
  let page: number;
  let pages: number;
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    counts = (await client.query(
      `SELECT count(*)::int AS total, (count(*) FILTER (WHERE severity_tier = 1))::int AS tier1 FROM clinical.crisis_tickets WHERE ${OPEN}`
    )).rows[0] as { total: number; tier1: number };
    mark = await queueMark(client);
    pages = Math.max(1, Math.ceil(counts.total / PAGE_SIZE));
    // any page number he types or keeps from an old link lands on a real page (never an empty queue, never an error)
    const asked = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
    page = Math.min(pages, Math.max(1, Number.isFinite(asked) ? asked : 1));
    // Tier 1 first, then the one waiting longest; id last, so the order is total. The queue is live: a ticket claimed
    // on an earlier page moves the rest up by one, so moving to the next page can skip one. The page says so, and page 1
    // is always one tap away (review, 10 Nov).
    rows = (await client.query(
      `SELECT id, created_at, source, severity_tier, status, timeout_at, owner_gone_at IS NOT NULL AS gone,
              EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = crisis_tickets.id AND e.kind = 'created' AND e.meta->>'unassessed' = 'true') AS unassessed
         FROM clinical.crisis_tickets
        WHERE ${OPEN}
        ORDER BY severity_tier NULLS LAST, created_at, id
        LIMIT $1 OFFSET $2`,
      [PAGE_SIZE, (page - 1) * PAGE_SIZE]
    )).rows;
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  // M3.6/M3.7: his session requests and his on-call switch (plain forms; work without JS)
  const booked = await expertBookingsWithMembers(me.accountId);
  await recordStaffRead(me, booked.map((b) => b.memberId), 'booking'); // L350: N33; the id stays on the server
  const bookings = booked.map(({ memberId: _m, ...b }) => ({ ...b, createdAt: new Date(b.createdAt).toISOString() }));
  const onCall = await onCallState(me.accountId);
  // ST5: HIS claimed tickets, each a lease he renews with a progress event — metadata only, nothing decrypted.
  // L812: never cut, Tier 1 first: one that is not listed cannot be read or kept
  const mine = (await getPool('clinical').query(
    `SELECT id, created_at, severity_tier, lease_until, (${THREAD_SQL} OR ${CUT_SQL}) AS care FROM clinical.crisis_tickets t
      WHERE status = 'claimed' AND claimed_by = $1 ORDER BY severity_tier NULLS LAST, claimed_at, id`, [me.accountId])).rows;
  const returned = await returnedFor(me.accountId);
  // PR-11: how many worries wait. Never in the way of the queue: null = not known
  const worries = await Promise.all([waitingWorries(me.accountId), myClaimedWorries(me.accountId)])
    .then(([w, m]) => ({ waiting: w.length, mine: m.length })).catch(() => null);
  const handovers = await handoversFor(me.accountId); // PR-18
  const lastNight = await fromLastNight().then((l) => l.length).catch(() => null); // PR-17: never in the way of the queue
  // F301: never in the way of the queue; null = could not be read, and the page says so
  const waiting = await heldWaiting().then((l) => l.map((r) => ({ tier: r.tier, since: r.since.toISOString(), written: r.written, stillAt: r.stillAt?.toISOString() ?? null }))).catch(() => null);
  return {
    heldWaiting: waiting, now: Date.now(), mark, worries, handovers, lastNight, closed: url.searchParams.get('done') === 'closed', back: url.searchParams.get('done') === 'back',
    tickets: rows.map((r: Record<string, any>) => ({ ...r, created_at: r.created_at.toISOString(), timeout_at: r.timeout_at?.toISOString() ?? null })),
    mine: mine.map((r: Record<string, any>) => ({ id: r.id as string, care: r.care === true, created_at: (r.created_at as Date).toISOString(), severity_tier: r.severity_tier as number | null, lease_until: r.lease_until ? (r.lease_until as Date).toISOString() : null })),
    noAlerts: !pushPublicKey() || !(await devicesOf(me.accountId)).some((d) => !d.gone), // SG4
    returned, returnedLine: RETURNED_LINE, bookings, onCall,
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
  // PR-18: his answer to "please take over"
  handover: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const form = await request.formData();
    const accept = form.get('answer') === 'yes';
    const res = await answerHandover({ noteId: String(form.get('id') ?? ''), expertId: me.accountId, accept });
    if (!res.ok) return fail(409, { message: res.reason === 'held' ? 'You cannot take him over: your reads are held for review. He stays with the professional who has him.' : 'Not taken over. That request went back to the queue, or it is not offered to you any more.' });
    if (accept) throw redirect(303, `/expert/ticket/${res.ticketId}`);
    return { declined: true };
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
    const seen = String(form.get('startsAt') ?? '');
    if (seen && Number.isNaN(Date.parse(seen))) return fail(400, { message: 'Bad request.' });
    // F303: saving failed, or it was saved and the answer was lost: the page can't know which, so it says so ⟦COPY-UNREVIEWED⟧
    const res = await decideBooking(me.accountId, id, decision as 'confirmed' | 'declined', seen || null).catch(() => null);
    if (!res) { log.error('booking_answer_failed', {}); return fail(503, { message: "We can't tell if your answer was saved. Look at the session requests below before you try again." }); }
    if (!res.ok && res.reason === 'moved') return fail(409, { message: 'He has changed the time since you opened this page. Look at the new time, then decide.' });
    return res.ok ? { booked: decision } : fail(400, { message: 'That request is not yours or was already decided.' });
  },
  claim: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const form = await request.formData();
    const ticketId = String(form.get('ticketId') ?? '');
    if (!ticketId) return fail(400, { message: 'missing ticketId' });
    // L368 review: a ticket handed back from him because he is held is not his to claim again while the hold stands
    // (each loop would restart the alerts). Any other ticket he may still claim (L352). A failed check never blocks.
    if (await claimBarred(ticketId, me.accountId)) {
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
