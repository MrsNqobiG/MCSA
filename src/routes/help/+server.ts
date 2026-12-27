import { createHash } from 'node:crypto';
import html from '$lib/generated/crisis-card.html?raw';
import type { RequestHandler } from './$types';

/**
 * A8 Help — the crisis card. The response is a build-time string: no database,
 * no session, no env, no dependency that can fail. Zero JavaScript in the payload.
 * The service worker caches this URL at install and serves it cache-first, so it
 * also works with no server at all once a man has opened the app once.
 *
 * L359 (workstream 6 item 5): the same security headers as the rest of the app. The hook adds nosniff, Referrer-Policy,
 * Permissions-Policy, HSTS and X-Frame-Options to every response; SvelteKit's CSP covers only pages it renders, so this
 * route sets its own, stricter one: no script at all, nothing framed, posted or loaded from elsewhere, and the card's
 * own <style> block allowed by its hash (never 'unsafe-inline'). Computed once from the card itself, so a regenerated
 * card carries its own hash. The card's bytes do not change.
 */
// browsers hash the style text as parsed, with every line ending already made LF: hash it the same way (review fix)
const styleHashes = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1].replace(/\r\n?/g, '\n'), 'utf8').digest('base64')}'`);
const CSP = [
  "default-src 'none'",
  "script-src 'none'",
  `style-src ${styleHashes.join(' ') || "'none'"}`,
  "img-src 'self'", // GC9: Firefox requests /favicon.ico on its own; the card holds no image (tests/unit/help-csp.test.ts)
  // the card runs no script at all (script-src 'none'), so this lets nothing a man meets connect anywhere; it keeps
  // same-origin requests working for code that is not the card's own (the test suite drives the API from this page)
  "connect-src 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "object-src 'none'"
].join('; ');

// The browser may keep the card for a day. With this the phone can ask "has it changed?" and pay for the card only if it has:
// SvelteKit answers 304 to a match by itself.
// The policy counts as a change too: the phone keeps the card with its headers.
const ETAG = `"${createHash('sha256').update(CSP).update(html).digest('base64url').slice(0, 32)}"`;

export const GET: RequestHandler = () =>
  new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=86400, stale-while-revalidate=2592000',
      etag: ETAG,
      'content-security-policy': CSP
    }
  });
