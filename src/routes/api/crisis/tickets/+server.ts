import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { raiseTicket } from '$lib/server/triage';
import { storeConfigured } from '$lib/server/db';
import { ticketIdentity } from '$lib/server/crisis-consent';
import { queuedByMismatch, NOT_YOURS } from '$lib/server/queued-by';
import { floodMark } from '$lib/server/flood';
import { requestTick } from '$lib/server/alert-outbox';

/**
 * Raise a crisis ticket. DELIBERATELY NO RATE LIMITER on this route — the crisis
 * path fails open (CLAUDE.md §4). If the clinical store is down or unconfigured,
 * the response still points at the cached card: nothing stands between a man and
 * the numbers.
 */
const Body = z.object({
  source: z.enum(['composer', 'checkin', 'help', 'dm', 'manual']),
  hint: z.enum(['not_safe', 'other_danger', 'heavy']).optional(),
  text: z.string().max(5000).optional(),
  // L91 DG1: a one-time uuid from the phone — the same request re-sent is one ticket. A bad or missing ref is never
  // a refusal: it is simply not used (the help path accepts every request).
  clientRef: z.string().max(64).optional(),
  // L93 (F-009): the phone sends consented:true for HIS request (it only asks with his Crisis-features switch on).
  // Consent is read again here, at every attempt: withdrawn since the tap → a definite refusal, and the phone stops.
  consented: z.boolean().optional(),
  // L133 (N2): he said Yes to the question asked in the moment (no standing Crisis-features consent): a single-use
  // consent is recorded with the words he saw, then the ticket is his. Never changes his switch.
  askedNow: z.boolean().optional(),
  // L93: seconds since he tapped (a retried or queued request), so the human knows how late it is. A sanity bound only.
  attemptedSeconds: z.number().int().min(0).max(366 * 24 * 3600).optional(),
  // L94: set on a request that waited in the phone's queue — whose it was. Another man's session never sends it.
  queuedBy: z.string().max(64).optional()
});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const POST: RequestHandler = async ({ request, locals, getClientAddress }) => {
  let parsed;
  try {
    parsed = Body.safeParse(await request.json());
  } catch {
    parsed = { success: false as const, error: null };
  }
  if (!parsed.success) {
    // even a malformed request gets the help pointer
    return json({ ok: false, helpUrl: '/help' }, { status: 400 });
  }
  if (!storeConfigured('clinical')) {
    return json({ ok: false, helpUrl: '/help', reason: 'store_unavailable' }, { status: 503 });
  }
  // L651 (gate 3): the session lookup itself failed, so "is this his?" cannot be answered. 503 is "try again" to the phone
  // (server-answer.js), so his kept request stays kept; a 409 here made the phone DROP it. Only a queued request is held
  // back here. A live request is not raised either while the lookup fails: it carries consented:true, and with no session
  // ticketIdentity answers 401 'signed_out', also "try again" (gate 5 corrected this comment). The anonymous copy is sent
  // by the phone (help-request.js L656; operator 1 Dec "do both"); this route only holds back the queued identified copy.
  if (parsed.data.queuedBy !== undefined && !locals.session && locals.sessionError) {
    return json({ ok: false, helpUrl: '/help', reason: 'unavailable' }, { status: 503 });
  }
  if (parsed.data.queuedBy !== undefined && queuedByMismatch(parsed.data.queuedBy, locals.session?.handle)) {
    // his request, kept on his phone, must not become someone else's ticket; the numbers were on his screen
    return json(NOT_YOURS, { status: 409 });
  }
  try {
    // identity is attached to a ticket ONLY with the man's specific Crisis-features consent (POPIA s26/s27;
    // operator decision 23 Sep); without it the ticket is raised as the help path always could — anonymous
    // L93: a FAILED consent lookup is not a "no" — for his own request it is "try again" (503), so an outage never
    // silently stops the phone's retries. Without the consented flag the old fail-open behaviour stands (anonymous).

    // L95: the flood mark is counted alongside the consent lookup (never after it), within the limiter's small budget;
    // it only labels a burst for the humans and can never refuse, delay or re-route this request
    const address = (() => { try { return getClientAddress(); } catch { return 'unknown'; } })();
    const [who, floodGroup] = await Promise.all([
      ticketIdentity({
        accountId: locals.session?.accountId ?? null, consented: parsed.data.consented === true, askedNow: parsed.data.askedNow === true,
        ref: parsed.data.clientRef && UUID.test(parsed.data.clientRef) ? parsed.data.clientRef : null,
        askedAt: parsed.data.attemptedSeconds !== undefined ? new Date(Date.now() - parsed.data.attemptedSeconds * 1000) : null
      }),
      floodMark(address)
    ]);
    if (!who.ok) {
      // never a refusal of HELP: the numbers are already on his screen; this is the consent rule for HIS ticket.
      // store_unavailable is 'try again' (503), so an outage never silently stops the phone's retries (L93).
      const status = who.reason === 'store_unavailable' ? 503 : who.reason === 'signed_out' ? 401 : 403;
      return json({ ok: false, helpUrl: '/help', reason: who.reason }, { status });
    }
    const res = await raiseTicket({
      raisedBy: who.raisedBy,
      source: parsed.data.source,
      hint: parsed.data.hint,
      text: parsed.data.text,
      clientRef: parsed.data.clientRef && UUID.test(parsed.data.clientRef) ? parsed.data.clientRef : undefined,
      meta: { ...(parsed.data.attemptedSeconds ? { attemptedSeconds: parsed.data.attemptedSeconds } : {}), ...(floodGroup ? { floodGroup } : {}) }
    });
    // L101: a Tier-1 request alerts the on-call experts NOW (the 10 s tick is the safety net). Never awaited: the
    // answer to his phone never waits on an alert.
    if (res.broadcast) requestTick(); // L103: debounced
    return json({ ok: true, ticketId: res.ticketId, tier: res.tier, helpUrl: '/help' });
  } catch {
    return json({ ok: false, helpUrl: '/help', reason: 'error' }, { status: 500 });
  }
};
