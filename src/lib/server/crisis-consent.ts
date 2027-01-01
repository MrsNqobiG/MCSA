import { hasConsent, recordOnceConsent, saidNoSince } from './identity';
import { wordings } from './consent-wording';
import { log } from './log';
import { recordFailOpen } from './metrics';
import { finishing } from './shutdown';

/**
 * L133 (worklist N2; operator 24 Oct, decisions file line 279): whose is this "I'm not safe" request?
 * Identity is attached to a crisis ticket ONLY with his specific consent (POPIA s26/s27; operator 23 Sep):
 *   - his standing Crisis-features switch, read live at every attempt (L93); or
 *   - a Yes to the question asked in the moment, recorded FIRST as a single-use consent ('crisis_request_once') with
 *     the words his phone says it showed (ours of that day where it can't say). It never turns his standing switch on, and nothing but this route can record it.
 * Signed out, there is nothing to consent to: the request goes without his name (operator, 23 Dec).
 * A failed lookup or a failed record is "try again" (store_unavailable), never a silent "no" (L93).
 * The question's words, and whether a Yes in the moment is valid consent for special personal information, are
 * CLINICIAN-UNSIGNED and lawyer-unconfirmed (the operator's own condition).
 */
export type TicketIdentity = { ok: true; raisedBy: string | null } | { ok: false; reason: 'consent_required' | 'signed_out' | 'store_unavailable' };

export function askNowWording(): string {
  return wordings().get('crisis_request_once')!.wording;
}

const NOTE_MS = 1000;
/**
 * He said Yes in the moment, and the request is his without that: we still read his switch as on (his "no" is on its way), or the team has it already. The Yes is
 * written down all the same, or his record would show a "no" and after it a request with nothing behind it. Nothing waits for this longer than a second, and
 * one that can't be written never stops his request: it is counted, and background_failures tells a person. (LAWYER: must it be kept?)
 */
export async function noteYes(accountId: string, ref: string, askedAt: Date | null, ageUnknown = false, wordingVersion?: string): Promise<void> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const writing = finishing(Promise.resolve().then(() => recordOnceConsent(accountId, 'crisis_request_once', ref, askedAt, ageUnknown, wordingVersion))).catch(() => { log.error('yes_not_noted', {}); recordFailOpen('yes_not_noted'); });
  await Promise.race([writing, new Promise<void>((ok) => { t = setTimeout(ok, NOTE_MS); })]);
  clearTimeout(t);
}

export async function ticketIdentity(input: { accountId: string | null; consented: boolean; askedNow: boolean; saidNo?: boolean; ref?: string | null; askedAt?: Date | null; overNo?: string; ageUnknown?: boolean; wordingVersion?: string }): Promise<TicketIdentity> {
  const { accountId, consented, askedNow } = input;
  if (!accountId) return consented || askedNow ? { ok: false, reason: 'signed_out' } : { ok: true, raisedBy: null };
  if (input.saidNo && (consented || askedNow)) return { ok: false, reason: 'consent_required' }; // his newest word is no: he is asked again (LAWYER)
  let standing: boolean;
  try { standing = await hasConsent(accountId, 'crisis_features'); } catch { return { ok: false, reason: 'store_unavailable' }; }
  if (standing) {
    if (askedNow && input.ref) await noteYes(accountId, input.ref, input.askedAt ?? null, input.ageUnknown === true, input.wordingVersion);
    return { ok: true, raisedBy: accountId };
  }
  if (askedNow) {
    // A Yes belongs to ONE request, so it needs that request's own ref (the phone always sends one). Without it nothing is
    // recorded and the ticket is raised as the help path always could — anonymous: never a refusal of help.
    if (!input.ref) return { ok: true, raisedBy: null };
    // a yes whose time we know never undoes a no he gave after it: he is asked again. One whose time nobody can say (his phone's clock was changed) still counts,
    // for this one request only, even where he switched Crisis features off after it: we can't tell, and nearly every man who is asked has an older no (LAWYER)
    // overNo: the one no that his phone knows came before this yes, though it reached us later (a slow line). Only used to leave that one out: never stored, never logged
    if (input.askedAt) try { if (await saidNoSince(accountId, 'crisis_features', input.askedAt, input.overNo)) return { ok: false, reason: 'consent_required' }; } catch { return { ok: false, reason: 'store_unavailable' }; }
    // one record per answer, stamped when he said Yes — retries, a kept copy and a race never add another
    try { await recordOnceConsent(accountId, 'crisis_request_once', input.ref, input.askedAt ?? null, input.ageUnknown === true, input.wordingVersion); } catch { return { ok: false, reason: 'store_unavailable' }; }
    return { ok: true, raisedBy: accountId };
  }
  if (consented) return { ok: false, reason: 'consent_required' };
  return { ok: true, raisedBy: null }; // the help path's old fail-open: an anonymous ticket
}
