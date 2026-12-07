import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { openExpertStream, isStillVerifiedExpert } from '$lib/server/expert-stream';

/**
 * L313 — the expert's live stream (server-sent events). Server-side authorisation on the connection: a verified,
 * MFA-enrolled expert only (authz.ts; UI hiding is never access control). Anyone else gets a plain 403, never a
 * redirect: an EventSource cannot follow one, and the page then shows "live updates paused" with its button.
 * The session is re-checked by the same rule (isStillVerifiedExpert) before any 'ticket' event and about every 25 s;
 * the stream ends when he signs out. Not cached; not answered by the service worker (it answers only navigations and
 * its own assets).
 */
const PLAIN = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' };

export const GET: RequestHandler = async ({ locals }) => {
  // L402 merge: the same rule as every staff handler (tests/unit/admin-handlers.test.ts), its refusal or enrol redirect
  // turned into the plain 403 an EventSource can read
  let me;
  try { me = requireStaff(locals, ['expert'], 'expert role'); } catch { return new Response('Forbidden', { status: 403, headers: PLAIN }); }
  const stream = await openExpertStream({ sessionId: me.id, stillExpert: isStillVerifiedExpert });
  return new Response(stream, {
    headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' }
  });
};
