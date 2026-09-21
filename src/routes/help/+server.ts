import html from '$lib/generated/crisis-card.html?raw';
import type { RequestHandler } from './$types';

/**
 * A8 Help — the crisis card. The response is a build-time string: no database,
 * no session, no env, no dependency that can fail. Zero JavaScript in the payload.
 * The service worker caches this URL at install and serves it cache-first, so it
 * also works with no server at all once a man has opened the app once.
 */
export const GET: RequestHandler = () =>
  new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=86400, stale-while-revalidate=2592000'
    }
  });
