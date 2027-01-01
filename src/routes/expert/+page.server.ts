import { z } from 'zod';
import { fail, redirect } from '@sveltejs/kit';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { FMT_DATE_TIME } from '$lib/sa-time';
import type { Actions, PageServerLoad } from './$types';
import { getPool, giveBack } from '$lib/server/db';
import { claimResult, sweepTimeouts, recordProgress, returnedFor, handBackHeld, heldOutOf, RETURNED_LINE } from '$lib/server/triage';
import { decryptField } from '$lib/server/crypto';
import { auditEvent } from '$lib/server/audit';
import { expertBookingsWithMembers, decideBooking, setOnCall, onCallState } from '$lib/server/bookings';
import { devicesOf, pushPublicKey } from '$lib/server/staff-push';
import { recordStaffRead } from '$lib/server/staff-read';
import { beforeDecrypt, isHeld } from '$lib/server/decrypt-guard';
import { queueMark, type QueueMark } from '$lib/server/queue-watch';
import { log } from '$lib/server/log';
import { recordFailOpen } from '$lib/server/metrics';
import retryCfg from '../../../config/crisis-retry.v0.json';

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

// L948: how long a request waited on his phone before it came to us, or that nobody knows (his phone's clock was changed)
const LATE = `(SELECT jsonb_build_object('seconds', coalesce(e.meta->'attemptedSeconds', e.meta->'queuedSeconds'), 'unknown', e.meta->'ageUnknown', 'yes', e.meta->'yesSeconds', 'answered', e.meta->'answeredSeconds', 'pressed', e.meta->'pressedSeconds') FROM clinical.ticket_events e
              WHERE e.ticket_id = crisis_tickets.id AND e.kind = 'created' ORDER BY e.id LIMIT 1) AS late,
             (SELECT jsonb_build_object('at', max(k.at), 'since', max(k.id) FILTER (WHERE k.at IS NULL) > (array_agg(k.id ORDER BY k.at DESC) FILTER (WHERE k.at IS NOT NULL))[1])
                FROM (SELECT p.id, CASE WHEN (p.meta->>'pressedSeconds')::int >= 0 THEN p.at - make_interval(secs => (p.meta->>'pressedSeconds')::int) END AS at
                        FROM clinical.ticket_events p WHERE p.ticket_id = crisis_tickets.id AND p.kind = 'pressed_again') k HAVING count(*) > 0) AS again`; // the last press we know the time of; since: one with no time came after it
type Late = { seconds: number | null; unknown: boolean | null; yes?: number | null; answered?: number | null; pressed?: number | null } | null;
/** Said only when it changes what he should think: config/crisis-retry.v0.json says from how long, or not known. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
function lateLine(late: Late, source: string | undefined, created: Date, again: { at: string | null; since?: boolean | null } | null): string {
  const what = source === 'checkin' ? 'This check-in' : 'This';
  // pressed again once we had it already, before his phone knew that: said whenever there is one (notePress)
  const later = !again ? '' : again.at ? `The button was pressed again: ${FMT_DATE_TIME.format(new Date(again.at))}, by his phone's clock.${again.since ? " It may have been pressed again since. We can't tell when." : ''}` : "The button was pressed again. We can't tell when.";
  const then = later && ` ${later}`;
  if (!late && (source === 'help' || source === 'checkin')) return `${what} may have waited on his phone before it reached us. We can't tell.${then}`; // its first record is missing
  const at = (ago: number) => FMT_DATE_TIME.format(new Date(created.getTime() - ago * 1000));
  // he was asked about it later, and said yes then: he was there at that moment (-1: his clock was changed since)
  // or he answered that he isn't the man signed in there: no yes of that man's, but somebody asked for a person at that moment
  const yes = typeof late?.answered === 'number' ? (late.answered < 0 ? ' Somebody at that phone asked for it to be sent after that.' : ` Somebody at that phone asked for it to be sent: ${at(late.answered)}, by the same clock.`)
    : typeof late?.yes !== 'number' ? '' : late.yes < 0 ? ' He said yes to sending it after that.' : ` He said yes to sending it: ${at(late.yes)}, by the same clock.`;
  const s = late?.seconds ?? 0, p = late?.pressed;
  // pressed again before it had gone: a danger of this minute must not read as hours old. Too soon after the first (secondPressSeconds) it is not said
  const known = typeof p === 'number' && p >= 0 && (late?.unknown === true || s - p >= retryCfg.secondPressSeconds);
  // one with a time came with the request itself, and a later one has none: the time we do know is not lost
  const more = later ? (known && !again?.at ? ` The button was pressed again: ${at(p as number)}, by the same clock. It may have been pressed again since. We can't tell when.` : then) : typeof p !== 'number' ? '' : p < 0 ? ' The button was pressed again after that.' : known ? ` The button was pressed again: ${at(p)}, by the same clock.` : '';
  if (late?.unknown === true) return `${what} waited on his phone before it reached us. We can't tell for how long.${yes}${more}`;
  return s < retryCfg.sayLateFromSeconds ? later || (known ? `The button was pressed again: ${at(p)}, by his phone's clock.` : '') : `${what} waited on his phone before it reached us. By his phone's clock it is from ${at(s)}.${yes}${more}`;
}

/** `signal`: nobody waits for it any more, so its connection is closed at once: a request for a person needs one */
async function waitingList(url: URL, signal: AbortSignal) {
  // the count and the page come from ONE snapshot (review, 10 Nov), so the line and the list never disagree
  const client = await getPool('clinical').connect();
  let mine = true; // given back once
  const cut = () => { if (mine) { mine = false; client.release(true); } };
  if (signal.aborted) cut();
  signal.addEventListener('abort', cut, { once: true });
  try {
    if (!mine) throw new Error('no time left');
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const counts = (await client.query(
      `SELECT count(*)::int AS total, (count(*) FILTER (WHERE severity_tier = 1))::int AS tier1 FROM clinical.crisis_tickets WHERE ${OPEN}`
    )).rows[0] as { total: number; tier1: number };
    const mark: QueueMark = await queueMark(client); // L313: the live banner's baseline, from this snapshot (one definition: queue-watch.ts)
    const pages = Math.max(1, Math.ceil(counts.total / PAGE_SIZE));
    // any page number he types or keeps from an old link lands on a real page (never an empty queue, never an error)
    const asked = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
    const page = Math.min(pages, Math.max(1, Number.isFinite(asked) ? asked : 1));
    // Tier 1 first, then the one waiting longest; id last, so the order is total. The queue is live: a ticket claimed
    // on an earlier page moves the rest up by one, so moving to the next page can skip one. The page says so, and page 1
    // is always one tap away (review, 10 Nov).
    const rows: Record<string, any>[] = (await client.query(
      `SELECT id, created_at, source, severity_tier, status, timeout_at, ${LATE}
         FROM clinical.crisis_tickets
        WHERE ${OPEN}
        ORDER BY severity_tier NULLS LAST, created_at, id
        LIMIT $1 OFFSET $2`,
      [PAGE_SIZE, (page - 1) * PAGE_SIZE]
    )).rows;
    await client.query('COMMIT');
    if (mine) { mine = false; client.release(); }
    return { counts, mark, rows, page, pages };
  } catch (e) {
    if (mine) { mine = false; await giveBack(client, e); }
    throw e;
  }
}

const SWEEP_MS = 4000, HELD_MS = 4000, CLINICAL_MS = 12_000;
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  // L306 (review, 10 Nov): never kept by the browser, so Back on a shared device cannot bring a man's words back
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  // No one read may take the page down with it: not the sweep, the waiting list, or the men he already holds.
  // A failure is counted for the monitor, and the page says which part it could not load; it never guesses.
  const miss = (name: 'sweep_failed' | 'expert_queue_failed' | 'expert_page_part_failed') => () => { log.error(name, {}); recordFailOpen(name); return null; };
  const part = <T>(p: Promise<T>) => p.then((value) => ({ value }), miss('expert_page_part_failed'));
  // the clinical reads one after another: that store has five connections, and a request for a person needs one of them. ST5: HIS claimed tickets, each a lease he renews with a progress event — metadata only, nothing decrypted.
  // One time limit for all of it, the sweep included: each read alone may take 8 seconds, and the phone gives up on the page at 30. What is
  // stopped or not begun counts as not loaded, and the rest of the page still comes.
  const until = Date.now() + CLINICAL_MS;
  const inTime = <T>(f: (gone: AbortSignal) => Promise<T>, most = CLINICAL_MS, ms = Math.min(most, until - Date.now())): Promise<T> => ms <= 0 ? Promise.reject(new Error('no time left')) : new Promise<T>((ok, no) => { const over = new AbortController(), t = setTimeout(() => { no(new Error('took too long')); over.abort(); }, ms); f(over.signal).then(ok, no).finally(() => clearTimeout(t)); });
  // L812: never cut, Tier 1 first: one that is not listed cannot be read or kept
  const clinical = async () => ({
    swept: await inTime(sweepTimeouts, SWEEP_MS).catch(miss('sweep_failed')),
    // the men he holds come before the list: he has promised them something. Capped, so neither can use up the other's time
    held: await part(inTime(() => getPool('clinical').query(
      `SELECT id, created_at, severity_tier, lease_until, source, (raised_by IS NOT NULL AND severity_tier = 1 AND EXISTS (SELECT 1 FROM clinical.ticket_events e
              WHERE e.ticket_id = crisis_tickets.id AND e.kind = 'created' AND e.meta->>'source' = 'help' AND e.meta->>'hint' = 'not_safe')) AS care, ${LATE} FROM clinical.crisis_tickets
      WHERE status = 'claimed' AND claimed_by = $1 ORDER BY severity_tier NULLS LAST, claimed_at, id`, [me.accountId]).then((r) => r.rows), HELD_MS)),
    list: await inTime((gone) => waitingList(url, gone)).catch(miss('expert_queue_failed')),
    returnedRead: await part(inTime(() => returnedFor(me.accountId)))
  });
  const [{ list, held, returnedRead }, booked, onCallRead, devices] = await Promise.all([
    clinical(),
    // M3.6: his session requests. L350, N33: the men's ids stay on the server, and nothing is shown that was not recorded as read
    part((async () => {
      const all = await expertBookingsWithMembers(me.accountId);
      await recordStaffRead(me, all.map((b) => b.memberId), 'booking');
      return all;
    })()),
    part(onCallState(me.accountId)), // M3.7: his on-call switch (plain forms; work without JS)
    pushPublicKey() ? part(devicesOf(me.accountId)) : { value: [] }
  ]);
  // no list, no baseline: the live banner then counts from nothing, so a ticket that is waiting shows as new, never hidden
  const { counts, mark, rows, page, pages } = list ?? { counts: { total: 0, tier1: 0 }, mark: { open: 0, latest: null }, rows: [], page: 1, pages: 1 };
  const bookings = (booked?.value ?? []).map(({ memberId: _m, ...b }) => ({ ...b, createdAt: new Date(b.createdAt).toISOString() }));
  return {
    mark,
    tickets: rows.map((r: Record<string, any>) => ({ ...r as { id: string; source: string; severity_tier: number | null; status: string }, late: lateLine(r.late, r.source, r.created_at, r.again), created_at: r.created_at.toISOString(), timeout_at: r.timeout_at?.toISOString() ?? null })),
    mine: (held?.value ?? []).map((r: Record<string, any>) => ({ id: r.id as string, late: lateLine(r.late, r.source, r.created_at, r.again), care: r.care === true, created_at: (r.created_at as Date).toISOString(), severity_tier: r.severity_tier as number | null, lease_until: r.lease_until ? (r.lease_until as Date).toISOString() : null })),
    noAlerts: devices ? !devices.value.some((d) => !d.gone) : null, // SG4; null: not known
    returned: returnedRead?.value ?? [], returnedLine: RETURNED_LINE, bookings, onCall: onCallRead?.value ?? null,
    failed: { mine: !held, bookings: !booked, onCall: !onCallRead, returned: !returnedRead },
    queueFailed: list === null,
    queue: { total: counts.total, tier1: counts.tier1, page, pages, from: rows.length ? (page - 1) * PAGE_SIZE + 1 : 0, to: (page - 1) * PAGE_SIZE + rows.length,
      nextCount: Math.min(PAGE_SIZE, Math.max(0, counts.total - page * PAGE_SIZE)), size: PAGE_SIZE }
  };
};

/** What each form may send. Anything else is a bad request. */
const uuid = z.string().regex(/^[0-9a-f-]{36}$/i);
const Progress = z.object({ ticketId: uuid, kind: z.enum(['contact', 'still_with_him']) });
const OnCall = z.object({ active: z.enum(['true', 'false']) }); // never off call by a form that says neither
const Book = z.object({ id: uuid, decision: z.enum(['confirmed', 'declined']), startsAt: z.string().refine((t) => !t || !Number.isNaN(Date.parse(t))).default('') });
const Claim = z.object({ ticketId: uuid });
const View = z.object({ ticketId: uuid, why: z.string().trim().default('') });
const formOf = async (request: Request) => Object.fromEntries(await request.formData());

export const actions: Actions = {
  // ST5: first contact made / still with him — renews the claim lease while the claim is still his
  progress: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const p = Progress.safeParse(await formOf(request));
    if (!p.success) return fail(400, { message: 'Bad request.' });
    const { ticketId, kind } = p.data;
    const res = await recordProgress(ticketId, me.accountId, kind);
    if (res.ok) return { progress: kind };
    if (res.reason === 'returned') return fail(409, { message: RETURNED_LINE });
    return fail(400, { message: 'That ticket is not claimed by you.' });
  },
  oncall: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const p = OnCall.safeParse(await formOf(request));
    if (!p.success) return fail(400, { message: 'Could not change the on-call switch.' });
    const res = await setOnCall(me.accountId, p.data.active === 'true');
    return res.ok ? { oncall: res.active } : fail(400, { message: 'Could not change the on-call switch.' });
  },
  book: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const p = Book.safeParse(await formOf(request));
    if (!p.success) return fail(400, { message: 'Bad request.' });
    const { id, decision, startsAt: seen } = p.data;
    const res = await decideBooking(me.accountId, id, decision, seen || null);
    if (!res.ok && res.reason === 'moved') return fail(409, { message: 'He has changed the time since you opened this page. Look at the new time, then decide.' });
    return res.ok ? { booked: decision } : fail(400, { message: 'That request is not yours or was already decided.' });
  },
  claim: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role');
    const p = Claim.safeParse(await formOf(request));
    if (!p.success) return fail(400, { message: 'Bad request.' });
    const { ticketId } = p.data;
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
    const p = View.safeParse(await formOf(request));
    if (!p.success) return fail(400, { message: 'Bad request.' });
    const { ticketId, why } = p.data;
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
