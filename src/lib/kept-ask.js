/**
 * Asking a man about a help request that this phone keeps and that has no yes behind it. The operator decided (23 Dec) that a request left on the
 * phone from an earlier visit is never sent without a name; where his yes is missing, "Take him to help" (operator, 28 Nov): the numbers, and the question under them.
 * Once a visit, "No" deletes it, and no time limit: the build's own, still to be confirmed.
 *
 * One question at a time. An older request is asked about only when nothing else of his is going on, and once in a visit. A new press is always a new
 * request, with its own time: it is never the answer to an older one, and never deletes it. So the older one stays on the phone, and he is asked
 * about it the next time he opens the app. "No" deletes only the request he was asked about, and from that moment it is not sent from this page, whether
 * or not the phone manages to delete it (`refused`). It is written down on the phone as well (said-no.js), so the next page knows it too.
 * Limits: a phone that keeps no settings, and a copy with no reference: there, closing the app before it is deleted loses that he said no.
 * Whoever says "I'm not him" about an older one, or answers after the sign-in has ended, asks for a person now, without a name: that is a new request too.
 * Said about the one made on this page, it is that same request, and it says when that answer was given: somebody was at the phone then.
 *
 * Once he has said yes, one made on this page goes by its live request (help-request.js), an older one by the phone's queue (kept-send.js).
 *
 * @typedef {{ clientRef: string | undefined, tappedAt: number | undefined, kept?: boolean, unsure?: boolean, held?: boolean, pressedAt?: number }} Kept pressedAt: he pressed again while it had no answer, and when; -1: not known. kept: false: this phone could not keep it. held: an older one that only this page has, so the phone's list says nothing about it. unsure: a try of it may have arrived
 * @typedef {{ askedNow?: boolean, notHim?: boolean } | undefined} Said
 * @param {{ show: (how: 'asked' | 'kept') => void, free: () => boolean, send: (k: Kept, marks: Record<string, unknown>, own: boolean) => void, drop: (ref: string | undefined, never: boolean, older: boolean, noted: boolean) => void, saidNo?: (ref: string | undefined) => boolean, noteNo?: (ref: string | undefined) => boolean }} page
 *   drop: takes it off the phone; never: it was never on it, and MCSA has not taken it, so a missing copy means nothing. older: one from before, whose button says "delete it". noted: his no is written down on the phone (noteNo; saidNo reads it).
 *   show: puts the question up ('asked': the request made on this page; 'kept': one from before). free: nothing else of his is on the screen or on its way.
 */
export function createKeptAsk(page) {
  /** every kept request that waits for his answer @type {Map<string | undefined, Kept & { own: boolean }>} */
  const waiting = new Map();
  /** from before this visit; asked about once in it */
  const before = new Set(), asked = new Set();
  /** he said no to these, and when @type {Map<string | undefined, number>} */
  const refused = new Map();
  /** @type {(Kept & { own: boolean }) | null} the one he is being asked about */
  let on = null;
  const offer = () => {
    if (on || !page.free()) return;
    on = [...waiting.values()].find((k) => !asked.has(k.clientRef)) ?? null;
    if (on) { asked.add(on.clientRef); page.show('kept'); }
  };
  /** the older one is not what he is answering now */
  const putBack = () => { if (on && !on.own) on = null; };
  /** what the page needs of a request to send it @param {Kept & { own: boolean }} k */
  const it = (k) => ({ clientRef: k.clientRef, tappedAt: k.tappedAt, ...(k.pressedAt === undefined ? {} : { pressedAt: k.pressedAt }), ...(k.own && k.kept === false ? { kept: false } : {}) });
  return {
    /** MCSA wants his yes for this one. @param {Kept} k @param {boolean} here pressed on this page */
    need(k, here) {
      if (this.refused(k.clientRef, k.tappedAt)) return;
      if (!here) before.add(k.clientRef);
      const own = !before.has(k.clientRef), one = { ...k, own };
      waiting.set(k.clientRef, one);
      if (own) { on = one; page.show('asked'); } else offer();
    },
    /** He said no to this one: never sent, and it goes off the phone. One with no reference is known by its time: a press after that no is a new request.
     *  @param {string | undefined} ref @param {number | undefined} tappedAt undefined: nobody can say when */
    refused(ref, tappedAt) { if (page.saidNo?.(ref)) return true; const at = refused.get(ref); return at !== undefined && (ref !== undefined || !(Number(tappedAt) > at)); },
    /** he said no to it on this page @param {string} ref */
    refusedHere: (ref) => refused.has(ref),
    /** it waits for his answer, so it is not sent now @param {string | undefined} ref */
    holds(ref) { if (!waiting.has(ref)) return false; offer(); return true; },
    /** "I'm not safe" pressed again: the same request while its own question is still open, with the time of this press; else a new one */
    pressed() { if (on?.own) { on.tappedAt = Date.now(); if (on.pressedAt !== undefined) on.pressedAt = undefined; } else putBack(); },
    /** @param {Said} said @returns {boolean} false: it is a new request, and not about a kept one */
    yes(said) {
      const k = on; on = null;
      if (!k || (said?.notHim && !k.own)) return false;
      waiting.delete(k.clientRef); asked.delete(k.clientRef); // refused once more after his yes: he is told by being asked again, never left with nothing
      page.send(it(k), { ...(k.tappedAt === undefined ? {} : { tappedAt: k.tappedAt }), ...(k.own && 'pressedAt' in k ? { pressedAt: k.pressedAt } : {}), // undefined: pressed after that, so its copy loses the older time
        ...(said?.notHim ? { notHim: true, askedNow: false, answeredAt: Date.now() } : { ...(said?.askedNow ? { askedNow: true } : {}), yesAt: Date.now() }) }, k.own);
      return true;
    },
    /** The phone was looked at. @param {string[] | null} there the references it still keeps; null: it could not be read @returns {boolean} the one he is being asked about is gone: another tab sent it, or cleared the phone */
    stillThere(there) {
      if (there) for (const [ref, k] of waiting) if (ref && !k.own && !k.held && !there.includes(ref)) waiting.delete(ref);
      if (!on || on.own || !on.clientRef || waiting.has(on.clientRef)) {
        if ([...waiting.values()].some((k) => k.held)) offer(); // no round of the queue comes by one that the phone doesn't have
        return false;
      }
      on = null;
      return true;
    },
    no() {
      const k = on; on = null;
      if (!k) return;
      refused.set(k.clientRef, Date.now()); waiting.delete(k.clientRef); asked.delete(k.clientRef); // another one with no reference is another request
      page.drop(k.clientRef, (k.own || k.held === true) && k.kept === false && !k.unsure, !k.own, page.noteNo?.(k.clientRef) === true);
    },
    /** nobody is signed in any more */
    signedOut: putBack,
    /** the phone is cleared, or another man is here: nothing of his is asked about or sent any more */
    clear() { waiting.clear(); asked.clear(); before.clear(); refused.clear(); on = null; },
    /** the switch is on now: they go as his, without a question. The one made on this page last. */
    allowed() { const them = [...waiting.values()].sort((a, b) => Number(a.own) - Number(b.own)).map(it); waiting.clear(); asked.clear(); on = null; return them; }
  };
}
