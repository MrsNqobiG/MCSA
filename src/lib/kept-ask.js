/**
 * Asking a man about a help request that this phone keeps and that has no yes behind it. The operator decided (23 Dec) that a request left on the
 * phone from an earlier visit is never sent without a name; that he is asked again before it goes as his is the build's own proposal, not decided yet.
 *
 * One question at a time. An older request is asked about only when nothing else of his is going on, and once in a visit. A new press is always a new
 * request, with its own time: it is never the answer to an older one, and never deletes it. So the older one stays on the phone, and he is asked
 * about it the next time he opens the app. "No" deletes only the request he was asked about.
 * Whoever says "I'm not him", or answers after the sign-in has ended, asks for a person now, without a name: that is a new request too.
 *
 * Once he has said yes, one made on this page goes by its live request (help-request.js), an older one by the phone's queue (kept-send.js).
 *
 * @typedef {{ clientRef: string | undefined, tappedAt: number | undefined }} Kept
 * @typedef {{ askedNow?: boolean, notHim?: boolean } | undefined} Said
 * @param {{ show: (how: 'asked' | 'kept') => void, free: () => boolean, send: (k: Kept, marks: Record<string, unknown>, own: boolean) => void, drop: (ref: string | undefined) => void }} page
 *   show: puts the question up ('asked': the request made on this page; 'kept': one from before). free: nothing else of his is on the screen or on its way.
 */
export function createKeptAsk(page) {
  /** every kept request that waits for his answer @type {Map<string | undefined, Kept & { own: boolean }>} */
  const waiting = new Map();
  /** from before this visit; asked about once in it */
  const before = new Set(), asked = new Set();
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
  const it = (k) => ({ clientRef: k.clientRef, tappedAt: k.tappedAt });
  return {
    /** MCSA wants his yes for this one. @param {Kept} k @param {boolean} here pressed on this page */
    need(k, here) {
      if (!here) before.add(k.clientRef);
      const own = !before.has(k.clientRef), one = { ...k, own };
      waiting.set(k.clientRef, one);
      if (own) { on = one; page.show('asked'); } else offer();
    },
    /** it waits for his answer, so it is not sent now @param {string | undefined} ref */
    holds(ref) { if (!waiting.has(ref)) return false; offer(); return true; },
    /** "I'm not safe" pressed again: the same request while its own question is still open, with the time of this press; else a new one */
    pressed() { if (on?.own) on.tappedAt = Date.now(); else putBack(); },
    /** @param {Said} said @returns {boolean} false: it is a new request, and not about a kept one */
    yes(said) {
      const k = on; on = null;
      if (!k || (said?.notHim && !k.own)) return false;
      waiting.delete(k.clientRef); asked.delete(k.clientRef); // refused once more after his yes: he is told by being asked again, never left with nothing
      page.send(it(k), { ...(k.tappedAt === undefined ? {} : { tappedAt: k.tappedAt }), ...(said?.notHim ? { notHim: true, askedNow: false } : { ...(said?.askedNow ? { askedNow: true } : {}), yesAt: Date.now() }) }, k.own);
      return true;
    },
    /** The phone was looked at. @param {string[]} there the references it still keeps @returns {boolean} the one he is being asked about is gone: another tab sent it, or cleared the phone */
    stillThere(there) {
      for (const [ref, k] of waiting) if (ref && !k.own && !there.includes(ref)) waiting.delete(ref);
      if (!on || on.own || !on.clientRef || waiting.has(on.clientRef)) return false;
      on = null;
      return true;
    },
    no() { const k = on; on = null; if (k) { waiting.delete(k.clientRef); page.drop(k.clientRef); } },
    /** nobody is signed in any more */
    signedOut: putBack,
    /** the phone is cleared, or another man is here: nothing of his is asked about or sent any more */
    clear() { waiting.clear(); asked.clear(); before.clear(); on = null; },
    /** the switch is on now: they go as his, without a question. The one made on this page last. */
    allowed() { const them = [...waiting.values()].sort((a, b) => Number(a.own) - Number(b.own)).map(it); waiting.clear(); asked.clear(); on = null; return them; }
  };
}
