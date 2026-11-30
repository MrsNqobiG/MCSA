import html from '$lib/generated/crisis-card.html?raw';
import { createHash } from 'node:crypto';
import type { RequestHandler } from './$types';

/**
 * A8 Help — the crisis card. The response is a build-time string: no database,
 * no session, no env, no dependency that can fail. Zero JavaScript in the payload.
 * The service worker caches this URL at install and serves it cache-first, so it
 * also works with no server at all once a man has opened the app once.
 *
 * L326: a strong validator (ETag), fixed per build because the card is. The worker re-checks the card on every open
 * of /help with signal (cache: 'no-store', sending the kept card's own ETag), so a corrected card is never held back by the browser's own cache; when
 * nothing changed the check costs an empty 304 on prepaid data. The long max-age stays: it keeps the card for a browser
 * with no worker (JavaScript off, a first visit).
 */
const ETAG = `"${createHash('sha256').update(html).digest('base64url').slice(0, 32)}"`;
const HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'public, max-age=86400, stale-while-revalidate=2592000',
  etag: ETAG
};

/** RFC 9110 §13.1.2: "*" or a list holding this ETag (weak comparison, so W/ forms match too). */
function matches(ifNoneMatch: string | null): boolean {
  if (!ifNoneMatch) return false;
  if (ifNoneMatch.trim() === '*') return true;
  return ifNoneMatch.split(',').some((t) => t.trim().replace(/^W\//, '') === ETAG);
}

export const GET: RequestHandler = ({ request }) =>
  matches(request.headers.get('if-none-match'))
    ? new Response(null, { status: 304, headers: HEADERS })
    : new Response(html, { headers: HEADERS });
