/**
 * S4 — the incident explainer (Amendment 01 §4b; approved 10 Nov). RULE-BASED TEMPLATES: no LLM, no model, $0.
 * Each flag (S1/S2/S3) and each fixed-rule response (S5, the decryption hold) becomes one plain-English line in four
 * parts: what happened, what was touched, what is still safe, what to do next. A line is built ONLY from a staff
 * reference, a count, a kind and a time; anything else on the input is dropped, so a timeline can never carry a
 * man's words, a typed reason or a note. ⟦COPY-UNREVIEWED⟧: words for the security reviewer and the operator.
 */

export type FlagIn = { at: number; key: string; kind: string; method: string; value: number; limit?: number };
export type ResponseIn = { at: number; type: string; ref: string | null; count: number };
export type Line = { at: number; what: string; touched: string; stillSafe: string; next: string };

const SAFE = 'The help card, the numbers and "I\'m not safe" do not depend on this and keep working.';
const KIND: Record<string, string> = { login: 'sign-ins', login_failed: 'failed sign-ins', decrypt: 'help requests read', export: 'exports and document views', tripwire: 'tripwire touches', staff_refused: 'refused requests to staff pages it may not open' }; // ⟦COPY-UNREVIEWED⟧ L386
const HOW: Record<string, string> = { ceiling: 'more than the fixed limit in five minutes', ewma: 'far above this account\'s own usual level', cusum: 'creeping up steadily over the last hour', iforest: 'unlike every other session the learned model has seen (learned model, synthetic)' };
const NEXT: Record<string, string> = {
  login: 'Check whether this person is signing in from somewhere new. If not them, reset their sign-in.',
  login_failed: 'Someone may be guessing this account\'s passphrase or code. The sign-in limit slows them; check with the person.',
  decrypt: 'Ask the person what they were doing. If they cannot explain it, lock down (two admins unlock).',
  export: 'Check what was exported and why. An unexplained export may be a breach: open an incident.',
  tripwire: 'A record nobody should ever touch was touched. Treat it as a breach until shown otherwise: lock down and open an incident.',
  staff_refused: 'Requests from this account were refused at staff pages it may not open. The record cannot show intent: a link opened from elsewhere counts too. If it is a staff account, ask the person. A member cannot be contacted from here: take no action against a member on this alone; if it goes on, look at the volume, not at a person.' // ⟦COPY-UNREVIEWED⟧ L386, reworded L395 (gate LEGAL-D), L398 (members watched too)
};

// review fix: only a reference ever reaches a line, never free text a caller passed by mistake
const REF = /^(S-[0-9a-f]{10}|system|G\d+)$/;
const UNKNOWN = 'an unknown account';
const safeRef = (r: unknown): string => (r != null && REF.test(String(r)) ? String(r) : UNKNOWN);

type Template = { what: (ref: string, n: number) => string; touched: string; next: string };

const flagLine = (kind: string, method: string): Template => ({
  // the learned model's value is a score, not a count, so its line names no number (review fix)
  what: (ref, n) => method === 'iforest' ? `${ref}: an hour of ${KIND[kind]} ${HOW[method]}.` : `${ref}: ${n} ${KIND[kind]}, ${HOW[method]}.`,
  touched: kind === 'decrypt' ? 'Help-request words were read by this account. Which ones is in the audit log, for a person to look at.'
    : kind === 'export' ? 'Data left the app by an export or a document view. The audit log says which.'
    : kind === 'tripwire' ? 'A planted record only. No man\'s record is a tripwire.'
    : kind === 'staff_refused' ? 'Nothing was opened: every try was refused before any page ran.'
    : 'Nothing was read: these are sign-in attempts.',
  next: NEXT[kind]
});

const RESPONSES: Record<string, Template> = {
  'lockdown.started': { what: (ref) => `Lockdown started${ref !== UNKNOWN ? ` by ${ref}` : ' by the fixed rule'}. Staff can no longer read help-request words, except once for a ticket they have claimed (break-glass, logged).`, touched: 'No more help-request words can be read by any staff account until two admins unlock.', next: 'Two different admins review what happened and each unlocks with a typed reason.' },
  'lockdown.unlock_vote': { what: (ref) => `${ref} agreed to unlock (one of two).`, touched: 'Nothing new.', next: 'A second, different admin must also agree.' },
  'lockdown.ended': { what: () => 'Lockdown ended: two admins agreed.', touched: 'Staff can read help-request words again, one at a time, each logged.', next: 'Keep watching this account and finish the incident record.' },
  'decrypt.held': { what: (ref) => `${ref} was held after reading many help requests in a short time.`, touched: 'This account can no longer read help-request words. It can still claim and answer tickets.', next: 'An admin other than this person reviews it and releases it with a typed reason.' },
  'decrypt.released': { what: (ref) => `A hold on ${ref} was released by another admin.`, touched: 'This account can read help-request words again, from a count of zero.', next: 'Nothing, unless it happens again.' },
  // L401: an hourly count entry is its own line, never a timed burst ⟦COPY-UNREVIEWED⟧
  'refusal.counted': { what: (ref, n) => `${ref}: ${n} more refused requests to staff pages in one hour, past its 30 (counted, not timed).`, touched: 'Nothing was opened: every request was refused before any page ran.', next: 'Read it with this account\'s other lines. A count is not a burst: when in that hour they came is not kept.' },
  'refusal.counted_shared': { what: (_ref, n) => `${n} more refused requests to staff pages in one hour, from many accounts counted together (not one account).`, touched: 'Nothing was opened: every request was refused before any page ran.', next: 'More than 10,000 accounts were refused in that hour: look at the volume, not at a person.' },
  'group.same_source': { what: (ref, n) => `${n} alerts look like one source (pattern ${ref}).`, touched: 'See the alerts in this group.', next: 'Treat them as one incident, not several. The grouping is a pattern, never proof of one machine or one person.' }
};

export const TEMPLATE_KEYS: string[] = [
  ...Object.keys(KIND).flatMap((k) => Object.keys(HOW).map((m) => `${k}/${m}`)),
  ...Object.keys(RESPONSES)
];

export function explain(flags: FlagIn[], responses: ResponseIn[]): Line[] {
  const lines: Line[] = [];
  for (const f of flags) {
    const ref = safeRef(f.key), n = Number(f.value), at = Number(f.at);
    if (KIND[f.kind] && HOW[f.method]) {
      const t = flagLine(f.kind, f.method);
      lines.push({ at, what: t.what(ref, n), touched: t.touched, stillSafe: SAFE, next: t.next });
    } else {
      lines.push({ at, what: `${ref}: an alert with no plain-English template yet (${String(f.kind).replace(/[^a-z_]/g, '')}/${String(f.method).replace(/[^a-z_]/g, '')}, count ${n}).`, touched: 'Unknown: look in the audit log.', stillSafe: SAFE, next: 'Ask the security reviewer; add a template for this alert.' });
    }
  }
  for (const r of responses) {
    const t = RESPONSES[r.type];
    const ref = safeRef(r.ref), n = Number(r.count), at = Number(r.at);
    if (t) lines.push({ at, what: t.what(ref, n), touched: t.touched, stillSafe: SAFE, next: t.next });
    else lines.push({ at, what: `A response with no plain-English template yet (${String(r.type).replace(/[^a-z_.]/g, '')}).`, touched: 'Unknown: look in the audit log.', stillSafe: SAFE, next: 'Ask the security reviewer; add a template.' });
  }
  return lines.sort((a, b) => a.at - b.at);
}
