/**
 * L112 — the one place a handle is checked and folded. A handle is [A-Za-z0-9_]{3,24} (the sign-up rule), so folding it
 * is plain ASCII lower-casing and matches PostgreSQL's lower() exactly. Anything else cannot exist: it is refused
 * before any limiter key or hash is made (an independent review found Unicode look-alikes — JS toLowerCase vs
 * PostgreSQL lower() — opening fresh limiter buckets for the same account).
 */
export const HANDLE_RE = /^[A-Za-z0-9_]{3,24}$/;
export function canonicalHandle(handle: unknown): string | null {
  return typeof handle === 'string' && HANDLE_RE.test(handle) ? handle.toLowerCase() : null;
}
