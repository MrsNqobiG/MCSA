/**
 * L91 DG1 — a one-time reference the phone puts on each check-in and help request, so that a copy re-sent after a
 * lost reply, a retry or a second tab lands once on the server (src/lib/server/checkin.ts, triage.ts insertTicket).
 * It is random and carries nothing: no content, no identity, no time. The queued copy keeps the same ref, so a
 * request that waited offline is still recognised as the same request.
 * crypto.randomUUID needs a secure context; without one (very old browsers) no ref is sent and nothing is
 * de-duplicated — the request itself always goes (a missing ref is never a refusal).
 * @returns {string | undefined}
 */
export function newClientRef() {
  try {
    return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * F2 — one reference per exact content. The same words sent again after a lost answer land once; changed words are a new
 * send, so an edit is never answered "done" with the old words. Call it with everything that is being sent.
 * @returns {(...content: unknown[]) => string | undefined}
 */
export function refForContent() {
  /** @type {{ key: string, ref: string | undefined } | null} */
  let last = null;
  return (...content) => {
    const key = JSON.stringify(content);
    if (last?.key !== key) last = { key, ref: newClientRef() };
    return last.ref;
  };
}
