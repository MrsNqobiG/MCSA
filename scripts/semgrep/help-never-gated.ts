// semgrep --test fixture for the help-never-gated rules (never imported by the app)
// ruleid: mcsa-help-never-gated-by-consent
import { hasConsent } from '$lib/server/identity';
// ruleid: mcsa-help-never-gated-by-consent
import { hasConsent as consentGiven } from '$lib/server/identity';
// ruleid: mcsa-help-never-gated-by-consent
import * as identity from '$lib/server/identity';
import { json, error, text, fail, redirect } from '@sveltejs/kit';
// ok: mcsa-crisis-response-carries-help
import { NOT_YOURS } from '$lib/server/queued-by';
declare const SOME_BODY: { ok: false };

export async function POST(a: string) {
  // ruleid: mcsa-help-never-gated-by-consent
  if (!(await hasConsent(a, 'crisis_features')))
    // ruleid: mcsa-crisis-response-carries-help
    return json({ ok: false, reason: 'consent_required' }, { status: 403 });
  // ruleid: mcsa-help-never-gated-by-consent
  if (!(await identity.hasConsent(a, 'crisis_features'))) return json({ ok: false, helpUrl: '/help' });
  // ruleid: mcsa-crisis-response-carries-help
  if (!a) error(400, 'bad');
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'y') return json(SOME_BODY, { status: 400 });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'z') return text('no');
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'w') return new Response('no', { status: 500 });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'v') return fail(400, { ok: false });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'u') return Response.json({ ok: false });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 't') redirect(303, '/elsewhere');
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'q') return Response.redirect('/elsewhere', 303);
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 's') return json({ ok: false, helpUrl: undefined });
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'r') return json({ ok: false, helpUrl: '/somewhere-else' });
  // ok: mcsa-crisis-response-carries-help
  if (a === 'x') return json(NOT_YOURS, { status: 409 });
  // ok: mcsa-crisis-response-carries-help
  return json({ ok: false, helpUrl: '/help', reason: 'error', consentGiven }, { status: 500 });
}

// L903c: a bare call that is NOT the import (a shadowing parameter); only `hasConsent(...)` sees it
export async function shadowed(hasConsent: (a: string, p: string) => Promise<boolean>, a: string) {
  // ruleid: mcsa-help-never-gated-by-consent
  return hasConsent(a, 'crisis_features');
}

// L903g: other ways to read consent on the crisis path
// ruleid: mcsa-help-never-gated-by-consent
import { currentConsents } from '$lib/server/identity';
declare const db: { query: (sql: string, args?: unknown[]) => Promise<unknown> };
export async function readsConsentOtherwise(a: string) {
  // ruleid: mcsa-help-never-gated-by-consent
  await currentConsents(a);
  // ruleid: mcsa-help-never-gated-by-consent
  await identity.currentConsents(a);
  // ruleid: mcsa-help-never-gated-by-consent
  await db.query(`SELECT purpose FROM operational.consent_records WHERE account_id = $1`, [a]);
}

// L903g: the NOT_YOURS exemption is for the pinned queued-by export only; aliases, Response.error and a bare throw
// ruleid: mcsa-crisis-response-carries-help
import { NOT_YOURS as ELSEWHERE } from '$lib/server/other';
// ruleid: mcsa-crisis-response-carries-help
import { json as j } from '@sveltejs/kit';
// ruleid: mcsa-crisis-response-carries-help
import { error as e } from '@sveltejs/kit';
// ruleid: mcsa-crisis-response-carries-help
import { text as t } from '@sveltejs/kit';
// ruleid: mcsa-crisis-response-carries-help
import { fail as f } from '@sveltejs/kit';
// ruleid: mcsa-crisis-response-carries-help
import { redirect as r } from '@sveltejs/kit';
export function local(a: string) {
  // ruleid: mcsa-crisis-response-carries-help
  const NOT_YOURS = { ok: false };
  if (a === 'p') return json(NOT_YOURS);
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'o') return Response.error();
  // ruleid: mcsa-crisis-response-carries-help
  if (a === 'n') throw new Error('boom');
  try {
    // ok: mcsa-crisis-response-carries-help
    throw new Error('caught');
  } catch (err) {
    return json({ ok: false, helpUrl: '/help', err: String(err) });
  }
}
export function caughtNoBinding() {
  try {
    // ok: mcsa-crisis-response-carries-help
    throw new Error('caught');
  } catch {
    return json({ ok: false, helpUrl: '/help' });
  }
}
export function others(x: string) {
  // ruleid: mcsa-crisis-response-carries-help
  let NOT_YOURS = { ok: false };
  return [ELSEWHERE, j, e, t, f, r, x, NOT_YOURS];
}
export function viaVar() {
  // ruleid: mcsa-crisis-response-carries-help
  var NOT_YOURS = { ok: false };
  return NOT_YOURS;
}

// a bare call that is NOT the import (a shadowing parameter); only `currentConsents(...)` sees it
export async function shadowedAll(currentConsents: (a: string) => Promise<unknown>, a: string) {
  // ruleid: mcsa-help-never-gated-by-consent
  return currentConsents(a);
}

// L903h: a rethrow inside catch escapes the route (no helpUrl)
export function rethrows(g: () => void) {
  try {
    g();
  } catch (err) {
    // ruleid: mcsa-crisis-response-carries-help
    throw err;
  }
  return json({ ok: true, helpUrl: '/help' });
}
