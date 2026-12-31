import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { raiseTicket, noNameLater, putNameTo, takeNameOff, ticketByRef } from '$lib/server/triage';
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
  // N20: "I'm not <handle>": the man who pressed it is not the one signed in here. It goes, or stays, without that name.
  notHim: z.boolean().optional(),
  // L91 DG1: a one-time uuid from the phone — the same request re-sent is one ticket. A bad or missing ref is never
  // a refusal: it is simply not used (the help path accepts every request).
  clientRef: z.string().max(64).optional(),
  // F903: he pressed again after every try went unanswered. Only used when the team has closed the first one: then this press is a new request.
  nextRef: z.string().max(64).optional(),
  // L93 (F-009): the phone sends consented:true for HIS request (it only asks with his Crisis-features switch on).
  // Consent is read again here, at every attempt: withdrawn since the tap → a definite refusal, and the phone stops.
  consented: z.boolean().optional(),
  // L133 (N2): he said Yes to the question asked in the moment (no standing Crisis-features consent): a single-use
  // consent is recorded with the words he saw, then the ticket is his. Never changes his switch.
  askedNow: z.boolean().optional(),
  // L93: seconds since he tapped (a retried or queued request), so the human knows how late it is. A sanity bound only.
  attemptedSeconds: z.number().int().min(0).max(366 * 24 * 3600).optional(),
  // L94: set on a request that waited in the phone's queue — whose it was. Another man's session never sends it.
  queuedBy: z.string().max(64).optional(),
  // F41: whose page a LIVE request comes from. Never a reason to refuse: see `shared` below. Empty = the page does not know.
  pageHandle: z.string().max(64).optional()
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
  // F300: kept on his phone, and nobody is signed in now: not final. The phone keeps it and sends it once he signs in; a look at his
  // session that failed is "try again". Only ANOTHER man signed in is the 409 below, after which the phone drops it.
  if (parsed.data.queuedBy !== undefined && !locals.session) {
    return locals.sessionUnknown ? json({ ok: false, helpUrl: '/help', reason: 'store_unavailable' }, { status: 503 }) : json({ ok: false, helpUrl: '/help', reason: 'signed_out' }, { status: 401 });
  }
  if (parsed.data.queuedBy !== undefined && queuedByMismatch(parsed.data.queuedBy, locals.session?.handle)) {
    // his request, kept on his phone, must not become someone else's ticket; the numbers were on his screen
    return json(NOT_YOURS, { status: 409 });
  }
  // F41: another man has signed in on this phone since the page was opened. The request goes at once, WITHOUT a name: under
  // the second man's name he would see the first man's thread, and refusing it would leave a man in danger alone. The
  // second man's consent is neither read nor written. No ticket id in the answer: this is his session.
  const shared = !!parsed.data.pageHandle && !!locals.session && queuedByMismatch(parsed.data.pageHandle, locals.session.handle);
  // F43 (operator, 23 Dec: "Yes, send it"): his session has ended. The same: at once, without a name, nothing recorded as
  // his consent. A session lookup that FAILED is not "signed out". F336 (operator, 30 Nov, "do both"): it goes at once, without a name, and is
  // marked as waiting for it; the phone goes on trying, and the same request gets his name when he is known again.
  const asked = parsed.data.consented === true || parsed.data.askedNow === true;
  const notHim = parsed.data.notHim === true;
  const nameless = shared || notHim || (asked && !locals.session);
  const uuid = (r?: string) => (r && UUID.test(r) ? r : undefined);
  let ref = uuid(parsed.data.clientRef), moved = false;
  const next = uuid(parsed.data.nextRef);
  const waits = asked && !notHim && !locals.session && locals.sessionUnknown === true && !!ref;
  /** F43: a copy kept on the phone went after he signed in: he reads plainly what it was and how old. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
  const arrived = (named: boolean) => {
    if (!parsed.data.queuedBy) return {};
    const s = parsed.data.attemptedSeconds ?? 0;
    const [n, unit] = s < 5400 ? [s / 60, 'minute'] : s < 129600 ? [s / 3600, 'hour'] : [s / 86400, 'day'];
    const age = Math.max(1, Math.round(n));
    return { notice: `Your request for help from ${age} ${unit}${age > 1 ? 's' : ''} ago has reached the on-call team${named ? '' : ', without your name'}.` };
  };
  /** What his page may say. No request id, and no way to a thread, unless the request is his and he is signed in. */
  const sent = (tier: number | null, named: boolean, again = false) =>
    json({ ok: true, tier, named, ...arrived(named), line: named ? 'sentOnly' : shared ? 'sentNoName' : 'sentNoReply', ...(again ? { again: true } : {}), ...(moved ? { ref } : {}), helpUrl: '/help' });
  try {
    if (ref && next && (await ticketByRef(ref))?.closed) { ref = next; moved = true; } // F903: that one is over; nobody would be alerted for it again
    // the same request again (a lost reply, a kept copy), now from another session than the one that raised it: it is
    // already with the team. Nothing is raised, and no consent or audit entry is written that would tie it to an account.
    const account = locals.session?.accountId;
    if (notHim && ref) await noNameLater(ref); // F336: first, so no name can come in behind the next line
    if (notHim && !shared && ref && account) await takeNameOff(ref, account); // N20: it had gone under the name of the man signed in here
    const prior = asked && ref ? await ticketByRef(ref) : null;
    // F336: known again, on his own page or from his own kept copy: the rule that every request follows decides if his name goes on
    const nameNow = !!prior && prior.nameWaits && prior.raisedBy === null && !nameless && !!(parsed.data.queuedBy || parsed.data.pageHandle);
    if (prior && !nameNow && (nameless || prior.raisedBy !== locals.session?.accountId)) return sent(prior.tier, prior.raisedBy !== null, waits && prior.nameWaits);
    // identity is attached to a ticket ONLY with the man's specific Crisis-features consent (POPIA s26/s27;
    // operator decision 23 Sep); without it the ticket is raised as the help path always could — anonymous
    // L93: a FAILED consent lookup is not a "no" — for his own request it is "try again" (503), so an outage never
    // silently stops the phone's retries. Without the consented flag the old fail-open behaviour stands (anonymous).

    // L95: the flood mark is counted alongside the consent lookup (never after it), within the limiter's small budget;
    // it only labels a burst for the humans and can never refuse, delay or re-route this request
    const address = (() => { try { return getClientAddress(); } catch { return 'unknown'; } })();
    const [who, floodGroup] = await Promise.all([
      nameless ? { ok: true as const, raisedBy: null } : ticketIdentity({
        accountId: locals.session?.accountId ?? null, consented: parsed.data.consented === true, askedNow: parsed.data.askedNow === true,
        ref: ref ?? null,
        askedAt: parsed.data.attemptedSeconds !== undefined ? new Date(Date.now() - parsed.data.attemptedSeconds * 1000) : null
      }),
      floodMark(address)
    ]);
    // F335: the team has it already, as his (its answer was lost), and he has turned Crisis features off since, or the look failed: it was sent
    if (!who.ok && prior && prior.raisedBy !== null) return sent(prior.tier, true);
    if (!who.ok && prior && who.reason !== 'store_unavailable') { await noNameLater(ref!); return sent(prior.tier, false); } // he doesn't agree to his name on it: it stays with the team as it is
    if (!who.ok) {
      // never a refusal of HELP: the numbers are already on his screen; this is the consent rule for HIS ticket.
      // store_unavailable is 'try again' (503), so an outage never silently stops the phone's retries (L93).
      const status = who.reason === 'store_unavailable' ? 503 : who.reason === 'signed_out' ? 401 : 403;
      return json({ ok: false, helpUrl: '/help', reason: who.reason }, { status });
    }
    if (nameNow && !(who.raisedBy && await putNameTo(ref!, who.raisedBy))) return sent(prior!.tier, false);
    const res = await raiseTicket({
      raisedBy: who.raisedBy,
      source: parsed.data.source,
      hint: parsed.data.hint,
      text: parsed.data.text,
      clientRef: ref,
      nameWaits: waits,
      meta: { ...(parsed.data.attemptedSeconds ? { attemptedSeconds: parsed.data.attemptedSeconds } : {}), ...(floodGroup ? { floodGroup } : {}) }
    });
    // L101: a Tier-1 request alerts the on-call experts NOW (the 10 s tick is the safety net). Never awaited: the
    // answer to his phone never waits on an alert.
    if (res.broadcast) requestTick(); // L103: debounced
    // two copies at once: if the one with the name was stored first, the name comes off now
    if (notHim && ref) await noNameLater(ref);
    if (notHim && !shared && ref && account) await takeNameOff(ref, account);
    if (nameless) return sent(res.tier, false, waits);
    return json({ ok: true, ticketId: res.ticketId, tier: res.tier, ...arrived(who.raisedBy !== null), ...(moved ? { ref } : {}), helpUrl: '/help' });
  } catch {
    return json({ ok: false, helpUrl: '/help', reason: 'error' }, { status: 500 });
  }
};
