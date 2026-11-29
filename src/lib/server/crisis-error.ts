/**
 * The body of an UNEXPECTED error (SvelteKit's handleError). On the crisis path (/api/crisis and everything under it)
 * it carries helpUrl, so "every crisis response carries the help link" holds even when a route throws (Integration
 * finding, 29 Nov). It never carries the error's text, a stack or anything from the request: the message is SvelteKit's
 * own generic one. Everywhere else SvelteKit's default body is kept. Pure.
 */
const CRISIS = /^\/api\/crisis(\/|$)/;

export function crisisErrorBody(pathname: string, _status: number, message: string): App.Error {
  if (!CRISIS.test(pathname)) return { message };
  return { message, ok: false, reason: 'server_error', helpUrl: '/help' };
}
